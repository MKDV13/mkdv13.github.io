import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projetos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projetos' }),
  schema: ({ image }) =>
    z.object({
      ordem: z.number(),
      titulo: z.string(),
      subtitulo: z.string(),
      resumo: z.string(),
      categoria: z.enum(['principal', 'seminario']),
      tipo: z.string(),
      estado: z.enum(['pronto', 'em-andamento']),
      estadoRotulo: z.string(),
      versao: z.string().optional(),
      branchPadrao: z.string().default('main'),
      publico: z.boolean(),
      hasMath: z.boolean().default(false),
      repoUrl: z.string().url().optional(),
      releaseTag: z.string().optional(),
      releaseUrl: z.string().url().optional(),
      releaseAssetUrl: z.string().url().optional(),
      releaseAssetNome: z.string().optional(),
      releaseAssetTamanho: z.string().optional(),
      releaseAssetSha256: z.string().regex(/^[0-9a-f]{64}$/i).optional(),
      downloadZipUrl: z.string().url().optional(),
      downloadZipRotulo: z.string().optional(),
      downloadExtraUrl: z.string().optional(),
      downloadExtraRotulo: z.string().optional(),
      avisoDownload: z.string().optional(),
      demoUrl: z.string().optional(),
      demoOnlineUrl: z.string().url().optional(),
      tecnologias: z.array(z.string()),
      filtros: z.array(z.string()),
      coautoria: z.string().optional(),
      contexto: z.string().optional(),
      licenca: z.string().optional(),
      capturaPrincipal: z.object({
        src: image(),
        alt: z.string(),
        legenda: z.string(),
      }),
      galeria: z
        .array(
          z.object({
            src: image(),
            alt: z.string(),
            legenda: z.string(),
          }),
        )
        .default([]),
      comparador: z
        .object({
          titulo: z.string(),
          legenda: z.string(),
          posicaoInicial: z.number().min(0).max(100).default(50),
          antes: z.object({
            src: image(),
            alt: z.string(),
            rotulo: z.string(),
          }),
          depois: z.object({
            src: image(),
            alt: z.string(),
            rotulo: z.string(),
          }),
        })
        .optional(),
      atualizadoEm: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    }),
});

export const collections = { projetos };
