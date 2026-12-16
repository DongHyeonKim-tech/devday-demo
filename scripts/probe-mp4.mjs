import { readFileSync } from "node:fs";
import { createFile, MP4BoxBuffer } from "mp4box";

const data = readFileSync("public/media/demo.mp4");
const copy = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
const file = createFile(true);
let segments = 0;
let lastCount = 0;

file.onError = (module, message) => {
  console.error("error", module, message);
};

file.onReady = (info) => {
  console.log(
    JSON.stringify(
      {
        mime: info.mime,
        duration: info.duration,
        timescale: info.timescale,
        tracks: info.tracks.map((track) => ({
          id: track.id,
          type: track.type,
          codec: track.codec,
          samples: track.nb_samples,
        })),
      },
      null,
      2,
    ),
  );

  file.onSegment = (_id, _user, buffer, _next, last) => {
    segments += 1;
    if (last) lastCount += 1;
    if (segments === 1) {
      console.log("first-segment", buffer.byteLength, Buffer.from(buffer).subarray(4, 8).toString());
    }
  };

  for (const track of info.tracks) {
    if (track.type === "video" || track.type === "audio") {
      file.setSegmentOptions(track.id, null, { nbSamples: 50 });
    }
  }

  const init = file.initializeSegmentation();
  console.log("init", init.buffer.byteLength, Buffer.from(init.buffer).subarray(4, 8).toString());
  file.start();
};

const boxed = MP4BoxBuffer.fromArrayBuffer(copy, 0);
file.appendBuffer(boxed);
file.flush();
console.log("segments", segments, "last", lastCount);
