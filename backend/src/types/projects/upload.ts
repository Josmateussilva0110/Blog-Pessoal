export interface UploadableFile {
  buffer: Buffer
  mimetype: string
  originalname: string
}

/** Arquivos do formulário de projeto: prints da galeria e, à parte, a capa */
export interface ProjectUploads {
  images: UploadableFile[]
  cover?: UploadableFile
}
