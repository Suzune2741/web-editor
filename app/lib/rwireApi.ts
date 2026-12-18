import {
  COMPILER_VERSIONS,
  type CompilerVersion,
  type ProjectData,
  type ProjectResponse,
  type code,
} from "~/types/rwire";

const API_BASE = "https://ceres.epi.it.matsue-ct.ac.jp/rwire";
const COMPILE_URL = "https://ceres.epi.it.matsue-ct.ac.jp/compile/code";
const VERSION_STORAGE_KEY = "compilerVersion";

export class ApiError extends Error {}

export const errorMessage = (e: unknown, fallback: string) =>
  e instanceof ApiError ? e.message : fallback;

export const encodeBase64 = (value: string): string => {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
};

export const decodeBase64 = (value: string): string => {
  const binary = atob(value);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};

const readJson = async <T,>(res: Response): Promise<T | null> => {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
};

const postJson = (url: string, body: unknown, signal?: AbortSignal) =>
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

const toCodeList = (projectId: string, data: ProjectData): code[] => [
  {
    id: projectId,
    nodeType: "Main",
    code: decodeBase64(data.mainCode),
  },
  ...data.nodeCodes.map((item) => ({
    id: item.id,
    nodeType: item.nodeType,
    code: decodeBase64(item.code),
  })),
];

/** プロジェクトを変換し、生成されたコード一覧を取得する */
export async function fetchProjectCode(
  id: string,
  version: string,
  signal?: AbortSignal,
): Promise<code[]> {
  const convertRes = await postJson(
    `${API_BASE}/project/${id}/convert`,
    { version },
    signal,
  );
  if (!convertRes.ok) throw new ApiError("コードの取得に失敗しました");

  const res = await fetch(`${API_BASE}/project/${id}`, { signal });
  if (!res.ok) throw new ApiError("コードの取得に失敗しました");

  const json = await readJson<ProjectResponse>(res);
  if (json?.status !== "ok" || !json.data) {
    throw new ApiError("コードの取得に失敗しました");
  }
  return toCodeList(id, json.data);
}

/** 編集したノードのコードを送って再コンパイルする */
export async function recompileProject(
  id: string,
  version: string,
  codeList: code[],
): Promise<code[]> {
  const nodeCodes = codeList
    .filter((item) => item.nodeType !== "Main")
    .map((item) => ({ id: item.id, code: encodeBase64(item.code) }));

  const res = await postJson(`${API_BASE}/project/${id}/recompile`, {
    version,
    nodeCodes,
  });
  const json = await readJson<ProjectResponse>(res);

  if (!res.ok || json?.status !== "ok" || !json.data) {
    const message = [json?.error?.message, json?.error?.details]
      .filter(Boolean)
      .join("\n");
    throw new ApiError(message || "再コンパイルに失敗しました");
  }
  return toCodeList(id, json.data);
}

/** Mainコードを書き込みサーバーに送り、書き込み用のIDを返す */
export async function uploadMainCode(mainCode: string): Promise<string> {
  const res = await postJson(COMPILE_URL, { code: encodeBase64(mainCode) });
  const json = await readJson<{ id?: string }>(res);
  if (!res.ok || !json?.id) throw new ApiError("アップロードに失敗しました");
  return json.id;
}

export const isCompilerVersion = (
  v: string | null | undefined,
): v is CompilerVersion =>
  !!v && (COMPILER_VERSIONS as readonly string[]).includes(v);

export const readSavedVersion = (): string | null => {
  try {
    return localStorage.getItem(VERSION_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const saveVersion = (v: CompilerVersion) => {
  try {
    localStorage.setItem(VERSION_STORAGE_KEY, v);
  } catch {}
};
