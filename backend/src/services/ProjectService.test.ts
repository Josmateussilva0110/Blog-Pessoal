import { beforeEach, describe, expect, it, vi } from "vitest"
import { createSupabaseModuleMock, queryResult } from "../test/supabaseMock"

vi.mock("../database/supabase/supabase", () => createSupabaseModuleMock())
vi.mock("../utils/projects/projectStorage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/projects/projectStorage")>()),
  uploadProjectImages: vi.fn(),
  removeStoragePaths: vi.fn(async () => undefined),
  removeProjectStorage: vi.fn(async () => undefined),
}))

import { supabaseAdmin } from "../database/supabase/supabase"
import { ProjectErrorCode } from "../types/projects/errorCode"
import { removeProjectStorage, removeStoragePaths, uploadProjectImages } from "../utils/projects/projectStorage"
import ProjectService from "./ProjectService"

const from = vi.mocked(supabaseAdmin.from)
const PROJECT_ID = "22222222-2222-4222-8222-222222222222"
const STORAGE_URL = "https://x.supabase.co/storage/v1/object/public/project-images"
const PRINT_URL = `${STORAGE_URL}/p/images/print.webp`
const COVER_URL = `${STORAGE_URL}/p/images/cover.webp`
const NEW_COVER_URL = `${STORAGE_URL}/p/images/new-cover.webp`
const coverFile = { buffer: Buffer.from(""), mimetype: "image/png", originalname: "capa.png" }
const USER_ID = "11111111-1111-4111-8111-111111111111"

const projectRow = {
  id: PROJECT_ID,
  slug: "meu-projeto",
  title: "Meu projeto",
  description: "Resumo",
  content_markdown: "# Texto",
  status: "wip",
  platform: "web",
  tech_stack: ["ts"],
  repo_url: null,
  cover_image_url: null,
  images: [],
  markdown_files: [],
  featured: false,
  created_at: "2026-11-09T12:00:00.000Z",
  updated_at: "2026-11-09T12:00:00.000Z",
}

const payload = {
  title: "Meu projeto",
  slug: "meu-projeto",
  contentMarkdown: "# Texto",
  description: "Resumo",
  status: "wip" as const,
  platform: "web" as const,
  techStack: ["ts"],
  featured: false,
  images: [],
}

describe("ProjectService", () => {
  beforeEach(() => {
    from.mockReset()
    vi.mocked(uploadProjectImages).mockReset()
    vi.mocked(removeStoragePaths).mockClear()
    vi.spyOn(console, "error").mockImplementation(() => undefined)
  })

  it("getById mapeia a linha para o tipo da API", async () => {
    from.mockReturnValue(queryResult({ data: projectRow }) as never)

    const result = await ProjectService.getById(PROJECT_ID)

    expect(result.status).toBe(true)
    if (result.status) expect(result.data).toMatchObject({ id: PROJECT_ID, techStack: ["ts"], repoUrl: undefined })
  })

  it("getById sem linha vira NOT_FOUND", async () => {
    from.mockReturnValue(queryResult({ data: null }) as never)

    expect(await ProjectService.getById(PROJECT_ID)).toEqual({
      status: false,
      error: { code: ProjectErrorCode.PROJECT_NOT_FOUND },
    })
  })

  it("getById com falha do banco vira FETCH_FAILED, não NOT_FOUND", async () => {
    from.mockReturnValue(queryResult({ error: { message: "boom" } }) as never)

    expect(await ProjectService.getById(PROJECT_ID)).toEqual({
      status: false,
      error: { code: ProjectErrorCode.PROJECT_FETCH_FAILED },
    })
  })

  it("list devolve itens e paginação", async () => {
    from.mockReturnValue(queryResult({ data: [projectRow], count: 7 }) as never)

    const result = await ProjectService.list({ page: 2, limit: 1 })

    expect(result.status).toBe(true)
    if (result.status) expect(result.data.pagination).toEqual({ page: 2, limit: 1, total: 7 })
  })

  it("create com slug em uso vira SLUG_EXISTS", async () => {
    from.mockReturnValue(queryResult({ data: { id: "outro" } }) as never)

    expect(await ProjectService.create(USER_ID, payload, { images: [] })).toEqual({
      status: false,
      error: { code: ProjectErrorCode.PROJECT_SLUG_EXISTS },
    })
  })

  it("create com URL de imagem externa vira ASSET_INVALID sem tocar no banco", async () => {
    const result = await ProjectService.create(USER_ID, { ...payload, images: ["https://rastreio.example/x.png"] }, { images: [] })

    expect(result).toMatchObject({ status: false, error: { code: ProjectErrorCode.PROJECT_ASSET_INVALID } })
    expect(from).not.toHaveBeenCalled()
  })

  it("create sem imagens devolve só o id", async () => {
    from
      .mockReturnValueOnce(queryResult({ data: null }) as never)
      .mockReturnValueOnce(queryResult({ data: { id: PROJECT_ID } }) as never)

    expect(await ProjectService.create(USER_ID, payload, { images: [] })).toEqual({ status: true, data: { id: PROJECT_ID } })
  })

  it("capa igual a um print da galeria (projeto antigo) não conta como capa própria", async () => {
    from.mockReturnValue(
      queryResult({ data: { ...projectRow, images: [PRINT_URL], cover_image_url: PRINT_URL } }) as never
    )

    const result = await ProjectService.getById(PROJECT_ID)

    if (!result.status) throw new Error("esperava sucesso")
    expect(result.data.coverImage).toBeUndefined()
  })

  it("update com capa externa vira ASSET_INVALID", async () => {
    from.mockReturnValue(queryResult({ data: { ...projectRow, cover_image_url: COVER_URL } }) as never)

    const result = await ProjectService.update(
      PROJECT_ID,
      { ...payload, coverImage: "https://rastreio.example/x.png" },
      { images: [] }
    )

    expect(result).toMatchObject({ status: false, error: { code: ProjectErrorCode.PROJECT_ASSET_INVALID } })
    expect(from).toHaveBeenCalledTimes(1)
  })

  it("update mantendo a capa não apaga o arquivo", async () => {
    from.mockReturnValue(queryResult({ data: { ...projectRow, cover_image_url: COVER_URL } }) as never)

    const result = await ProjectService.update(PROJECT_ID, { ...payload, coverImage: COVER_URL }, { images: [] })

    expect(result.status).toBe(true)
    expect(removeStoragePaths).toHaveBeenCalledWith("project-images", [])
  })

  it("update com capa nova apaga a anterior", async () => {
    from.mockReturnValue(queryResult({ data: { ...projectRow, cover_image_url: COVER_URL } }) as never)
    vi.mocked(uploadProjectImages).mockResolvedValue([NEW_COVER_URL])

    const result = await ProjectService.update(PROJECT_ID, payload, { images: [], cover: coverFile })

    expect(result.status).toBe(true)
    expect(removeStoragePaths).toHaveBeenCalledWith("project-images", ["p/images/cover.webp"])
  })

  it("update com falha no envio da capa não altera o projeto", async () => {
    from.mockReturnValue(queryResult({ data: { ...projectRow, cover_image_url: COVER_URL } }) as never)
    vi.mocked(uploadProjectImages).mockRejectedValue(new Error("boom"))

    const result = await ProjectService.update(PROJECT_ID, payload, { images: [], cover: coverFile })

    expect(result).toMatchObject({ status: false, error: { code: ProjectErrorCode.PROJECT_UPDATE_FAILED } })
    expect(from).toHaveBeenCalledTimes(1)
    expect(removeStoragePaths).not.toHaveBeenCalled()
  })

  it("update com falha no envio dos prints apaga a capa nova e mantém a atual", async () => {
    from.mockReturnValue(queryResult({ data: { ...projectRow, cover_image_url: COVER_URL } }) as never)
    vi.mocked(uploadProjectImages).mockResolvedValueOnce([NEW_COVER_URL]).mockRejectedValueOnce(new Error("boom"))

    const result = await ProjectService.update(PROJECT_ID, payload, { images: [coverFile], cover: coverFile })

    expect(result.status).toBe(false)
    expect(from).toHaveBeenCalledTimes(1)
    expect(removeStoragePaths).toHaveBeenCalledTimes(1)
    expect(removeStoragePaths).toHaveBeenCalledWith("project-images", ["p/images/new-cover.webp"])
  })

  it("create com falha no envio da capa desfaz o projeto", async () => {
    from
      .mockReturnValueOnce(queryResult({ data: null }) as never)
      .mockReturnValue(queryResult({ data: { id: PROJECT_ID } }) as never)
    vi.mocked(uploadProjectImages).mockRejectedValue(new Error("boom"))

    const result = await ProjectService.create(USER_ID, payload, { images: [], cover: coverFile })

    expect(result).toMatchObject({ status: false, error: { code: ProjectErrorCode.PROJECT_CREATE_FAILED } })
    // slug, insert e o delete que desfaz
    expect(from).toHaveBeenCalledTimes(3)
    expect(removeProjectStorage).toHaveBeenCalledWith(PROJECT_ID)
  })

  it("remove sem linha apagada vira NOT_FOUND", async () => {
    from.mockReturnValue(queryResult({ data: [] }) as never)

    expect(await ProjectService.remove(PROJECT_ID)).toEqual({
      status: false,
      error: { code: ProjectErrorCode.PROJECT_NOT_FOUND },
    })
  })
})
