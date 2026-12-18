import { useState } from "react";
import type { code } from "~/types/rwire";

type WriteProgramModalProps = {
  isOpen: boolean;
  busy: boolean;
  codeList: code[];
  initialTarget: code | null;
  onClose: () => void;
  onConfirmWrite: (target: code) => void;
};

export function WriteProgramModal({
  isOpen,
  busy,
  codeList,
  initialTarget,
  onClose,
  onConfirmWrite,
}: WriteProgramModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [previewTarget, setPreviewTarget] = useState<code | null>(
    initialTarget,
  );

  if (!isOpen) return null;

  const activePreview = previewTarget ?? initialTarget ?? codeList[0] ?? null;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredCodeList = normalizedQuery
    ? codeList.filter(
        (item) =>
          item.id.toLowerCase().includes(normalizedQuery) ||
          item.nodeType.toLowerCase().includes(normalizedQuery) ||
          item.code.toLowerCase().includes(normalizedQuery),
      )
    : codeList;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-lg bg-white p-5 text-black shadow-[0_0_10px_rgba(0,0,0,0.2)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ヘッダー */}
        <div className="mb-3 flex shrink-0 items-center justify-between gap-4">
          <h4 className="text-base font-semibold">
            書き込みたいプログラムを選択してください
          </h4>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-800"
          >
            閉じる
          </button>
        </div>

        {/* 絞り込み検索 */}
        <div className="mb-3 flex shrink-0 items-center gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ID・nodeType・コード内容で絞り込み..."
            className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="shrink-0 rounded border border-gray-300 px-2.5 py-1.5 text-xs text-gray-600 hover:bg-gray-100"
            >
              クリア
            </button>
          )}
        </div>

        {/* 候補一覧 + コードプレビュー */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-2">
          {/* 左：候補リスト */}
          <div className="max-h-80 overflow-y-auto rounded border border-gray-200 p-2">
            {filteredCodeList.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">
                一致するプログラムがありません
              </p>
            ) : (
              <ul className="space-y-1.5">
                {filteredCodeList.map((item) => {
                  const isSelected = activePreview?.id === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setPreviewTarget(item)}
                        className={`w-full rounded border px-3 py-2 text-left transition-colors ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50"
                            : "border-gray-200 hover:bg-gray-50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono text-sm font-medium">
                            {item.id}
                          </span>
                          <span className="shrink-0 rounded bg-gray-200 px-2 py-0.5 text-xs text-gray-700">
                            {item.nodeType}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* 右：コードプレビュー */}
          <div className="flex max-h-80 min-h-0 flex-col rounded border border-gray-200 bg-gray-900 text-gray-100">
            <div className="flex shrink-0 items-center justify-between border-b border-gray-700 px-3 py-2 text-xs">
              <span className="truncate font-mono text-gray-300">
                {activePreview ? activePreview.id : "プレビュー未選択"}
              </span>
              {activePreview && (
                <span className="shrink-0 rounded bg-gray-700 px-2 py-0.5 text-gray-200">
                  {activePreview.nodeType}
                </span>
              )}
            </div>
            <pre className="min-h-0 flex-1 overflow-auto p-3 font-mono text-xs leading-relaxed">
              <code>
                {activePreview
                  ? activePreview.code
                  : "// 左から候補を選択してください"}
              </code>
            </pre>
          </div>
        </div>

        {/* フッターアクション */}
        <div className="mt-4 flex shrink-0 items-center justify-end gap-2 border-t border-gray-200 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-gray-300 px-4 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
          >
            キャンセル
          </button>
          <button
            type="button"
            disabled={!activePreview || busy}
            onClick={() => {
              if (!activePreview) return;
              onConfirmWrite(activePreview);
            }}
            className="rounded bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            このコードを書き込む
          </button>
        </div>
      </div>
    </div>
  );
}
