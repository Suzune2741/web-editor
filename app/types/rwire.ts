export type code = {
  id: string;
  nodeType: string;
  code: string;
};

export type ProjectData = {
  mainCode: string;
  nodeCodes: code[];
};

export type ProjectResponse = {
  status: string;
  data?: ProjectData;
  error?: { message?: string; details?: string };
};

export type Status = "idle" | "converting" | "recompiling" | "uploading";

export const COMPILER_VERSIONS = ["3.4.0", "4.0.0"] as const;
export type CompilerVersion = (typeof COMPILER_VERSIONS)[number];
export const DEFAULT_VERSION: CompilerVersion = COMPILER_VERSIONS[0];
