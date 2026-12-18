import { EditorComponent } from "~/components/Editor";
import type { code } from "~/types/rwire";

type EditorPaneProps = {
  codeList: code[];
  setCodeList: React.Dispatch<React.SetStateAction<code[]>>;
  index: number;
  setIndex: React.Dispatch<React.SetStateAction<number>>;
  onChange: (index: number, value: string | undefined) => void;
};

export function EditorPane({
  codeList,
  setCodeList,
  index,
  setIndex,
  onChange,
}: EditorPaneProps) {
  return (
    <EditorComponent
      code={codeList[index]?.code ?? ""}
      handleEditorChange={(value) => onChange(index, value)}
      codeList={codeList}
      setCodeList={setCodeList}
      open={index}
      setOpen={setIndex}
    />
  );
}
