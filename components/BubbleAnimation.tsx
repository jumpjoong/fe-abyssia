"use client";

import Lottie from "lottie-react";
import bubbleAnimation from "../public/bubbles.json";

// lottie-react 와 bubbles.json 을 이 모듈에 격리해 next/dynamic 으로만 로드한다
export default function BubbleAnimation() {
  return (
    <Lottie
      animationData={bubbleAnimation}
      loop={true}
      autoplay={true}
      className="full-screen-bubbles"
    />
  );
}
