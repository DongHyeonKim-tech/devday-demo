export const project = {
  title: "서교 101",
  kicker: "서울 · 문화시설",
  location: "마포구 서교동",
  year: "2026",
  lead: "좁은 골목의 높이를 지키고, 안쪽만 밝게 연 작은 문화시설입니다.",
  summary:
    "길은 좁고 이웃 건물은 낮습니다. 거리에서 보이는 층은 두 칸으로 눌렀고, 사람들이 모이는 홀만 천장을 열었습니다. 들어서는 동안 높이와 빛이 조금씩 달라집니다.",
  interior:
    "홀은 지나가기만 하는 복도가 아닙니다. 빛이 떨어지는 자리를 가운데 두고, 전시와 모임은 그 주변을 따라 놓았습니다.",
  night: "밤에는 입면의 선만 남습니다. 낮에 보이던 분절이 불빛으로 다시 읽힙니다.",
  facts: [
    { label: "위치", value: "서울 마포" },
    { label: "용도", value: "문화시설" },
    { label: "규모", value: "지상 4층" },
    { label: "연도", value: "2026" },
  ],
  videoSrc: "/media/demo.mp4",
  posterCandidates: ["media/poster.webp", "media/poster.jpg", "media/poster.png"],
  films: [
    {
      key: "plain" as const,
      title: "전경",
      caption: "거리에서 바라본 낮",
      method: "기본 재생",
    },
    {
      key: "guard" as const,
      title: "홀",
      caption: "빛이 머무는 중심",
      method: "우클릭 방지",
    },
    {
      key: "blob" as const,
      title: "야간",
      caption: "켜진 뒤의 윤곽",
      method: "Blob",
    },
  ],
};
