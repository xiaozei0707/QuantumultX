
// 中国移动净化设置图片映射
// 从原始 Surge 模块提取 Base64 PNG
// 通过 QX 二进制响应返回图片

const match = $request.url.match(
  /\/cmccpure\/(icon|comm_sel|comm_unsel)\.png/
);

if (!match) {
  $done({});
} else {
  const name = match[1];

  const source = {
    url: "https://raw.githubusercontent.com/Tag36/Surge/refs/heads/main/cmcc.sgmodule"
  };

  $task.fetch(source).then(response => {
    const pattern = new RegExp(
      "cmccpure/" + name +
      "\\.png data-type=base64 data=\"([^\"]+)\""
    );

    const result = response.body.match(pattern);

    if (!result) {
      throw new Error("没有找到图片：" + name);
    }

    const b64 = result[1];
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

    const padding = b64.endsWith("==") ? 2 :
                    b64.endsWith("=") ? 1 : 0;

    const bytes = new Uint8Array(
      b64.length / 4 * 3 - padding
    );

    let offset = 0;

    for (let i = 0; i < b64.length; i += 4) {
      const a = chars.indexOf(b64[i]);
      const b = chars.indexOf(b64[i + 1]);
      const c = b64[i + 2] === "=" ? 0 :
                chars.indexOf(b64[i + 2]);
      const d = b64[i + 3] === "=" ? 0 :
                chars.indexOf(b64[i + 3]);

      const value = (a << 18) | (b << 12) |
                    (c << 6) | d;

      if (offset < bytes.length)
        bytes[offset++] = (value >> 16) & 255;

      if (offset < bytes.length)
        bytes[offset++] = (value >> 8) & 255;

      if (offset < bytes.length)
        bytes[offset++] = value & 255;
    }

    $done({
      status: "HTTP/1.1 200 OK",
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-store"
      },
      bodyBytes: bytes.buffer
    });

  }).catch(error => {
    console.log("中国移动图片映射失败：" + error);
    $done({});
  });
}
