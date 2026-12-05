import React from "react";
import { Composition } from "remotion";
import { CodeLyricMV_V2 } from "./CodeLyricMV_V2";
import { SONG_DATA } from "./songData";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="CodeLyricMV"
      component={CodeLyricMV_V2}
      durationInFrames={SONG_DATA.totalFrames}
      fps={SONG_DATA.fps}
      width={1080}
      height={1920}
    />
  );
};
