// The list behind the grid on index.html, in display order. Each work's own
// page is a hand-tuned file: works/<id>/index.html. To add a work:
// 1. Make a folder works/<id>/ with its images and its own index.html
//    (copy another work's page as a starting point).
//    Full-size sources go in works/<id>/original/, which git ignores;
//    the page uses web-sized copies.
// 2. Append one object to PROJECTS below:
//    - `title`, `tags`: shown under the grid thumbnail. The work's page has
//      its own copy of this text, so change both.
//    - `size`: "small", "normal", or "big". Controls how much width the
//      grid thumbnail takes (small = 3/5 of normal, big = 1.4x normal);
//      height always follows the thumbnail image's own aspect ratio,
//      uncropped.
//    - `thumbnail`: the filename (in works/<id>/) used as the grid
//      thumbnail. Must be an image or gif — not a video.

var PROJECTS = [
  {
    id: "2026-playball",
    title: "[기본소득당] 2026 플레이볼",
    tags: ["web", "interaction"],
    size: "big",
    thumbnail: "01.jpg"
  },
  {
    id: "manual-phase-shifter",
    title: "수동위상변환장치",
    tags: ["interaction", "installation", "graphic"],
    size: "normal",
    thumbnail: "01.jpg"
  },
  {
    id: "okdk-supporters",
    title: "[기본소득당] 오키도키 서포터즈!",
    tags: ["graphic", "identity"],
    size: "small",
    thumbnail: "01.jpg"
  },
  {
    id: "green-onion-picket",
    title: "[기본소득당] 대파 퍼포먼스 피켓",
    tags: ["graphic"],
    size: "normal",
    thumbnail: "01.jpg"
  },
  {
    id: "path-of-literature",
    title: "메가스터디 러셀 — 고도연, 〈문학의도〉",
    tags: ["editorial"],
    size: "normal",
    thumbnail: "01.jpg"
  },
  {
    id: "path-of-literature-detail-1",
    title: "〈문학의도〉 — 상세",
    tags: ["editorial"],
    size: "normal",
    thumbnail: "01.jpg"
  },
  {
    id: "path-of-literature-detail-2",
    title: "〈문학의도〉 — 상세",
    tags: ["editorial"],
    size: "small",
    thumbnail: "01.jpg"
  },
  {
    id: "queer-parade-fan",
    title: "[기본소득당] 2024 서울퀴어퍼레이드 부채",
    tags: ["graphic"],
    size: "normal",
    thumbnail: "01.jpg"
  },
  {
    id: "queer-parade-booth-poster",
    title: "[기본소득당] 2024 서울퀴어퍼레이드 부스 포스터",
    tags: ["graphic", "motion"],
    size: "big",
    thumbnail: "01.jpg"
  },
  {
    id: "queer-parade-poster",
    title: "[기본소득당] 2024 서울퀴어퍼레이드 포스터",
    tags: ["graphic"],
    size: "small",
    thumbnail: "01.jpg"
  },
  {
    id: "new-order-archiving",
    title: "[새로운 질서] 장소 아카이빙",
    tags: ["web"],
    size: "normal",
    thumbnail: "01.jpg"
  },
  {
    id: "foundation-design",
    title: "기초디자인",
    tags: ["graphic", "motion"],
    size: "normal",
    thumbnail: "01.jpg"
  },
  {
    id: "ornaments",
    title: "오너먼츠",
    tags: ["graphic", "motion"],
    size: "small",
    thumbnail: "01.jpg"
  },
  {
    id: "lookbook",
    title: "룩북",
    tags: ["editorial", "photography"],
    size: "normal",
    thumbnail: "01.jpg"
  },
  {
    id: "lookbook-detail-1",
    title: "룩북 — 상세",
    tags: ["photography"],
    size: "big",
    thumbnail: "01.jpg"
  },
  {
    id: "lookbook-detail-2",
    title: "룩북 — 상세",
    tags: ["photography"],
    size: "small",
    thumbnail: "01.jpg"
  },
  {
    id: "lookbook-detail-3",
    title: "룩북 — 상세",
    tags: ["photography"],
    size: "normal",
    thumbnail: "01.jpg"
  }
];
