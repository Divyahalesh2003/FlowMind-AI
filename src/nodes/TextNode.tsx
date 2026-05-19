import { memo, useState } from "react";

export default memo(function TextNode() {
  const [text, setText] = useState("Type here");

  return (
    <div
      className="
      min-w-[120px]
      px-4
      py-2

      rounded-lg

      border
      border-dashed
      border-[#334155]

      bg-black/40
      backdrop-blur-sm
    "
    >
      <input
        value={text}
        onChange={(e) =>
          setText(e.target.value)
        }
        className="
        bg-transparent
        outline-none
        text-white
        text-[18px]
        w-full
      "
      />
    </div>
  );
});