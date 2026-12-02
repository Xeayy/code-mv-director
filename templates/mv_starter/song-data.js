// Starter sample song skeleton (replace with output from scripts/analyze_audio.py)
export const SONG_DATA = {
  audioFile: "",
  duration: 18.0,
  bpm: 96,
  beats: [
    0.0, 0.625, 1.25, 1.875, 2.5, 3.125, 3.75, 4.375,
    5.0, 5.625, 6.25, 6.875, 7.5, 8.125, 8.75, 9.375,
    10.0, 10.625, 11.25, 11.875, 12.5, 13.125, 13.75, 14.375,
    15.0, 15.625, 16.25, 16.875, 17.5
  ],
  peaks: [0.0, 5.0, 10.0, 14.375],
  cuts: [6.0, 12.0],
  lyrics: [
    { id: 1, start: 0.5, end: 5.5, text: "夜雨落在站台旧路灯下" },
    { id: 2, start: 6.2, end: 11.5, text: "纸船顺着水洼漂向远方" },
    { id: 3, start: 12.2, end: 17.5, text: "等天亮后风会吹散所有迷惘" }
  ]
};
