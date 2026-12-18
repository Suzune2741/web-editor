import { useCallback, useEffect, useState } from "react";
import {
  isCompilerVersion,
  readSavedVersion,
  saveVersion,
} from "~/lib/rwireApi";
import { DEFAULT_VERSION, type CompilerVersion } from "~/types/rwire";

export function useCompilerVersion(urlVersion: string | null) {
  const [version, setVersionState] = useState<CompilerVersion>(DEFAULT_VERSION);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setVersionState(
      [urlVersion, readSavedVersion()].find(isCompilerVersion) ??
        DEFAULT_VERSION,
    );
    setReady(true);
  }, [urlVersion]);

  // ユーザーが選んだときだけ保存する
  const setVersion = useCallback((v: string) => {
    if (!isCompilerVersion(v)) return;
    setVersionState(v);
    saveVersion(v);
  }, []);

  return { version, setVersion, ready };
}
