import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { EditorPane } from "~/components/EditorPane";
import { WriteProgramModal } from "~/components/WriteProgramModal";
import { useCompilerVersion } from "~/hooks/useCompilerVersion";
import {
  fetchProjectCode,
  recompileProject,
  uploadMainCode,
} from "~/lib/rwireApi";
import { COMPILER_VERSIONS, type Status, type code } from "~/types/rwire";
import { notify, notifyError } from "~/lib/notify";
import { IoFolderOpenOutline, IoSaveOutline } from "react-icons/io5";
const BASE =
  "inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed";
const BTN_PRIMARY = `${BASE} bg-emerald-600 text-white hover:bg-emerald-700`;
const BTN_SECONDARY = `${BASE} border border-gray-300 bg-blue-600 text-white hover:bg-blue-800`;
const SELECT =
  "rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 disabled:opacity-40";

const makeUniqueId = (baseName: string, existing: code[]): string => {
  const usedIds = new Set(existing.map((item) => item.id));
  if (!usedIds.has(baseName)) return baseName;

  let counter = 2;
  while (usedIds.has(`${baseName} (${counter})`)) {
    counter += 1;
  }
  return `${baseName} (${counter})`;
};

const buildDownloadFileName = (rawId: string): string => {
  const cleaned = rawId.replace(/\s*\(\d+\)$/, "").trim() || "code";
  return /\.[a-zA-Z0-9]+$/.test(cleaned) ? cleaned : `${cleaned}.rb`;
};

export function Main() {
  const [searchParams] = useSearchParams();
  const mainId = searchParams.get("id") ?? "";
  const [writeProgramId, setWriteProgramId] = useState<string | undefined>(
    undefined,
  );
  const {
    version: compilerVersion,
    setVersion: setCompilerVersion,
    ready: versionReady,
  } = useCompilerVersion(searchParams.get("version"));

  const [codeList, setCodeList] = useState<code[]>([]);
  const [leftIndex, setLeftIndex] = useState(0);
  const [rightIndex, setRightIndex] = useState(0);
  const [isMultiEditor, setIsMultiEditor] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [selectFileFlag, setSelectFileFlag] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const busy = status !== "idle";

  // プロジェクトID・バージョンが決まったら変換してコードを取得する
  useEffect(() => {
    if (!mainId || !versionReady) return;

    const controller = new AbortController();

    const load = async () => {
      setStatus("converting");
      try {
        const items = await fetchProjectCode(
          mainId,
          compilerVersion,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        setCodeList(items);
        setLeftIndex(0);
        setRightIndex(0);
        setWriteProgramId(undefined);
      } catch (e) {
        if (controller.signal.aborted) return;
        console.error(e);
        notifyError(e, "サーバーとの通信に失敗しました");
      } finally {
        if (!controller.signal.aborted) setStatus("idle");
      }
    };
    void load();

    return () => controller.abort();
  }, [mainId, compilerVersion, versionReady]);

  const updateCode = useCallback((index: number, value: string | undefined) => {
    setCodeList((prev) =>
      prev[index]
        ? prev.map((item, i) =>
            i === index ? { ...item, code: value ?? "" } : item,
          )
        : prev,
    );
  }, []);

  const handleClickLoadFile = () => {
    if (busy) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const content = await file.text();
      setCodeList((prev) => {
        const nextItem: code = {
          id: makeUniqueId(file.name, prev),
          nodeType: file.name,
          code: content,
        };
        setLeftIndex(prev.length);
        return [...prev, nextItem];
      });
    } catch (err) {
      console.error(err);
      notifyError(e, "ファイルの読み込みに失敗しました");
    }
  };

  const handleSaveFile = () => {
    if (busy) return;
    const target = codeList[leftIndex];
    if (!target) {
      notify("warning", "保存できるコードがありません");
      return;
    }

    const blob = new Blob([target.code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = buildDownloadFileName(target.id);
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleRecompile = async () => {
    if (!mainId) {
      notify("warning", "プロジェクトIDが取得できません");
      return;
    }
    if (busy) return;

    setStatus("recompiling");
    try {
      setCodeList(await recompileProject(mainId, compilerVersion, codeList));
      notify("success", "再コンパイルに成功しました");
    } catch (e) {
      console.error(e);
      notifyError(e, "再コンパイル中にエラーが発生しました");
    } finally {
      setStatus("idle");
    }
  };

  const writeTargetCode = async (target: code) => {
    if (busy) return;

    setStatus("uploading");
    try {
      const writeId = await uploadMainCode(target.code);
      const url = new URL("https://kaniwriter.poporon.org/");
      url.searchParams.set("id", writeId);
      window.open(url.toString(), "_blank");
    } catch (e) {
      console.error(e);
      notifyError(e, "マイコン書き込みサーバーとの通信に失敗しました");
    } finally {
      setStatus("idle");
    }
  };

  const handleOpenWriteModal = () => {
    if (busy) return;
    if (codeList.length === 0) {
      notify("warning", "書き込めるコードがありません");
      return;
    }
    setSelectFileFlag(true);
  };

  const initialModalTarget =
    codeList.find((item) => item.id === writeProgramId) ?? codeList[0] ?? null;

  return (
    <div>
      <h1 className="m-2 flex text-3xl font-bold text-gray-800">
        mruby/c Editor
      </h1>

      <input
        ref={fileInputRef}
        type="file"
        accept=".rb,.txt,text/*"
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
      />

      <div className="m-2 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          disabled={busy}
          className={BTN_SECONDARY}
          onClick={handleClickLoadFile}
        >
          <IoFolderOpenOutline /> 読み込み
        </button>
        <button
          type="button"
          disabled={busy || !codeList[leftIndex]}
          className={BTN_SECONDARY}
          onClick={handleSaveFile}
        >
          <IoSaveOutline /> 保存
        </button>

        <button
          type="button"
          className={BTN_SECONDARY}
          onClick={() => setIsMultiEditor((p) => !p)}
        >
          {isMultiEditor ? "タブを1つにする" : "タブを2つにする"}
        </button>

        <div className="flex items-center gap-1.5">
          <label
            htmlFor="compilerVersion"
            className="text-sm text-gray-600 dark:text-black"
          >
            コンパイラ
          </label>
          <select
            id="compilerVersion"
            value={compilerVersion}
            disabled={busy}
            onChange={(e) => setCompilerVersion(e.target.value)}
            className={SELECT}
          >
            {COMPILER_VERSIONS.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          disabled={busy || !mainId}
          className={BTN_PRIMARY}
          onClick={handleRecompile}
        >
          {status === "recompiling" ? "再コンパイル中..." : "再コンパイル"}
        </button>
        <button
          type="button"
          disabled={busy}
          className={BTN_PRIMARY}
          onClick={handleOpenWriteModal}
        >
          {status === "uploading" ? "書き込み準備中..." : "マイコンへ書き込む"}
        </button>
      </div>

      <WriteProgramModal
        key={selectFileFlag ? (initialModalTarget?.id ?? "open") : "closed"}
        isOpen={selectFileFlag}
        busy={busy}
        codeList={codeList}
        initialTarget={initialModalTarget}
        onClose={() => setSelectFileFlag(false)}
        onConfirmWrite={(target) => {
          setWriteProgramId(target.id);
          setSelectFileFlag(false);
          void writeTargetCode(target);
        }}
      />

      <div className="mx-2 border-3 dark:border-zinc-400">
        <div className="flex bg-gray-800">
          <EditorPane
            codeList={codeList}
            setCodeList={setCodeList}
            index={leftIndex}
            setIndex={setLeftIndex}
            onChange={updateCode}
          />
          {isMultiEditor && (
            <>
              <span className="w-1 bg-gray-100" />
              <EditorPane
                codeList={codeList}
                setCodeList={setCodeList}
                index={rightIndex}
                setIndex={setRightIndex}
                onChange={updateCode}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
