---
title: Frotas
slug: frotas
description: Sistema de acompanhamento de equipes externas. O app Android registra o caminho do colaborador só durante o turno, funciona sem internet e calcula distância, tempo em movimento e tempo parado.
status: wip
platform: mobile
techStack: [Flutter, Dart, Kotlin, SQLite, TypeScript, Node.js, Express, Firebase]
featured: false
---

## Frotas — Turnos e Trajetos de Equipes Externas

### O que o app faz

- **Iniciar e encerrar o turno** com um toque. A localização só é registrada entre os dois
- **Mapa ao vivo do próprio turno**, com a posição atual, o caminho percorrido e o nome da cidade
- **Métricas na hora**: distância, duração, tempo em movimento, tempo parado e quanto falta para o prazo
- **Coleta em segundo plano**, com a tela apagada e uma notificação fixa enquanto o turno está ativo
- **Funciona sem internet**: os pontos ficam no aparelho e são enviados quando a rede volta. Encerrar o turno também funciona offline
- **Histórico** dos últimos 7 dias ou de um período escolhido, com o caminho de cada turno no mapa e as paradas de 3 minutos ou mais
- **Tema claro, escuro ou do sistema**

### O que a API oferece à coordenação

- **Gestão de colaboradores**: criar conta, trocar de equipe e desativar o acesso
- **Encerrar um turno à distância** e configurar o prazo máximo
- **Estatísticas** por período, colaborador e equipe, com a distância por dia
- **Exportação automática para o Google Sheets**, que guarda o registro permanente


---

## Estrutura do projeto

O app, a API, as regras do banco e o script da planilha ficam em um só repositório.

```
frotas/
├── app/                     # App Android em Flutter
│   ├── lib/
│   │   ├── core/            # Tema, configuração, regras de coleta e métricas
│   │   ├── data/            # API, SQLite, GPS e filas de envio
│   │   ├── models/          # Turno, ponto e usuário
│   │   ├── state/           # Estado do turno, do histórico e da rede
│   │   ├── features/        # Login, turno, histórico, perfil e aviso de localização
│   │   └── widgets/         # Componentes reutilizáveis
│   ├── android/             # Kotlin: nome da cidade e aviso de coleta interrompida
│   └── test/                # Testes de unidade e de widget
├── backend/                 # API em TypeScript
│   ├── src/                 # Rotas, controllers, services e schemas
│   └── tests/               # Testes de contrato e de serviço
├── firebase/                # Regras de segurança do banco e testes no emulador
└── apps-script/             # Exportação para o Google Sheets
```

| Camada | Tecnologias principais |
|--------|------------------------|
| **App** | Flutter, Dart, **Provider** (estado), **Dio** (rede) |
| **Localização** | **geolocator**, com serviço em primeiro plano do Android |
| **Mapa** | **flutter_map** com **OpenStreetMap** |
| **Dados no aparelho** | **SQLite** (sqflite) |
| **Nativo (Android)** | Kotlin, **Geocoder** e notificações |
| **API** | Node.js, **Express 5**, TypeScript e **Zod** |
| **Banco e login** | **Firebase Realtime Database** e **Firebase Auth** |
| **Planilha** | **Google Apps Script** |
| **Testes** | flutter_test, **Vitest**, Supertest e emulador do Firebase |

---

## Arquitetura

O login é feito no Firebase Auth, e a API confere o token e o perfil em cada chamada. Só a API grava no banco: as regras de segurança bloqueiam a escrita de qualquer cliente.

```mermaid
flowchart LR
    App[App Android] -->|login| Auth[Firebase Auth]
    App -->|pontos e turnos| API[API Express]
    API -->|confere o token| Auth
    API -->|leitura e escrita| DB[(Realtime Database)]
    Cron[Tarefa agendada] -->|encerra turnos vencidos| API
    Sheets[Google Sheets] -->|busca o que mudou| API
```

A escolha do **Realtime Database** em vez do Firestore veio do volume. O plano gratuito do Firestore limita as gravações por dia, e um sistema que grava pontos de GPS o dia todo passaria desse limite.

---

## Fluxos principais

### 1. Da leitura do GPS ao ponto no mapa

O GPS é lido a cada 5 segundos, mas nem toda leitura vira ponto. O app guarda uma a cada **30 segundos ou 20 metros**, o que vier primeiro.

```mermaid
flowchart TB
    Read[Leitura do GPS] --> Mock{Localização falsa?}
    Mock -->|sim| Warn[Não vira ponto<br/>e o app avisa]
    Mock -->|não| Acc{Precisão de<br/>até 50 m?}
    Acc -->|não| Drop[Descarta]
    Acc -->|sim| Rule{Passaram 30 s<br/>ou 20 m?}
    Rule -->|não| Drop
    Rule -->|sim| Save[Guarda no SQLite<br/>e desenha no mapa]
```

Essa regra fica no próprio app porque o filtro nativo do Android exige tempo **e** distância juntos, e não um ou outro.

### 2. Envio sem perder nem repetir pontos

```mermaid
sequenceDiagram
    participant GPS
    participant Fila as Fila no SQLite
    participant API
    participant DB as Banco
    GPS->>Fila: guarda o ponto
    loop a cada 30 s
        Fila->>API: lote de até 60 pontos
        API->>DB: grava só os que ainda não existem
        API-->>Fila: ids confirmados
        Fila->>Fila: remove os confirmados
    end
```

- Um ponto só sai da fila **depois que a API confirma**. Se a resposta se perde, ele é enviado de novo
- O id do ponto é gerado no aparelho, então um reenvio **não cria duplicata**
- A fila é separada por usuário e sobrevive ao fechamento do app
- A resposta do envio também avisa se o turno foi encerrado pela coordenação ou pelo prazo

### 3. Encerrar sem internet

O GPS para no mesmo instante, e o pedido fica guardado com a hora do toque. Quando a rede volta, o app envia os pontos, o resumo e o encerramento, **nessa ordem**. O turno termina na hora certa, e não na hora em que a conexão voltou.

Se o colaborador esquecer o turno aberto, o app avisa 30 minutos antes do prazo. Ao vencer, a API encerra o turno sozinha.

---

## Como as métricas são calculadas

Parado, o GPS oscila alguns metros a cada leitura. Somar tudo daria quilômetros a quem não saiu do lugar. Por isso cada trecho entre dois pontos é classificado antes de entrar na conta:

| Velocidade média do trecho | Como conta |
|----------------------------|------------|
| Acima de 150 km/h | Erro de GPS: o ponto é ignorado |
| A partir de 3 km/h | Em movimento: soma na distância |
| Abaixo de 3 km/h | Parado ou caminhada devagar |

No último caso, os trechos seguidos são avaliados juntos. Quem **se afasta** de onde estava está caminhando, e quem continua no mesmo lugar está parado. O resumo e o mapa do histórico usam a mesma regra, para não mostrarem números diferentes.

---

## Privacidade

Localização é um dado sensível, e isso guiou o projeto desde o começo:

- **Só durante o turno.** Fora dele, o GPS apenas mostra a posição no mapa com o app aberto, sem gravar nem enviar
- **Aviso antes do primeiro uso**, com aceite registrado. Sem ele, a API não deixa iniciar um turno. Se o texto muda, todos leem de novo
- **Sem a permissão de localização o tempo todo**: basta "durante o uso do app"
- **Posição aproximada** (cerca de 100 metros) para consultar o nome da cidade
- **Prazo para os dados**: os pontos do caminho saem do banco depois de 90 dias, e ficam os turnos e suas métricas. A cópia dos pontos fica na planilha
- **Fora do backup do Android**, para o trajeto não ir parar em outro aparelho

