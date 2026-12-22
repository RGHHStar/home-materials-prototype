const seeds = [
  {
    id: 106,
    email: "emma.chen@example.com",
    initials: "EC",
    category: "suggestion",
    section: "materials",
    date: "2026-09-28T14:42:00Z",
    status: "pending",
    message: {
      zh: "很喜欢材料对比功能！希望能同时比较三种保温材料，并增加适合加拿大寒冷地区的推荐。",
      en: "I love the material comparisons! Could we compare three insulation options at once, with recommendations for colder Canadian climates?",
    },
  },
  {
    id: 105,
    email: "oliver.martin@example.com",
    initials: "OM",
    category: "issue",
    section: "assessment",
    date: "2026-09-28T13:15:00Z",
    status: "pending",
    message: {
      zh: "在手机上完成住宅评估后，返回上一页时之前选择的内容消失了。可以保留填写进度吗？",
      en: "After completing the assessment on my phone, going back clears my choices. Could my progress be preserved?",
    },
  },
  {
    id: 104,
    email: "sophie.tremblay@example.com",
    initials: "ST",
    category: "correction",
    section: "learning",
    date: "2026-09-27T20:06:00Z",
    status: "pending",
    message: {
      zh: "可持续住宅文章中，一处法文的材料名称似乎没有翻译完整。谢谢你们提供双语内容。",
      en: "One material name in the French sustainable housing article seems only partly translated. Thank you for making the site bilingual!",
    },
  },
  {
    id: 103,
    email: "liam.wilson@example.com",
    initials: "LW",
    category: "suggestion",
    section: "design",
    date: "2026-09-27T16:30:00Z",
    status: "done",
    message: {
      zh: "希望在设计住宅后，可以把选好的材料清单导出为 PDF，方便和家人一起讨论。",
      en: "Could we export our selected materials as a PDF after designing a home? It would help when discussing ideas with family.",
    },
    replies: [
      {
        date: "2026-09-27T18:00:00Z",
        sample: {
          zh: "谢谢你的建议！我们已经记录了导出材料清单的需求，会在规划后续功能时考虑。",
          en: "Thanks for the suggestion! We have noted the request to export a materials list and will consider it when planning future features.",
        },
      },
    ],
  },
  {
    id: 102,
    email: "ava.patel@example.com",
    initials: "AP",
    category: "other",
    section: "general",
    date: "2026-09-26T19:20:00Z",
    status: "done",
    message: {
      zh: "页面很清晰，终于能用比较容易理解的方式了解不同住宅材料的区别了。期待后续更新！",
      en: "The pages are really clear. I can finally understand the differences between housing materials. Looking forward to the updates!",
    },
  },
  {
    id: 101,
    email: "noah.lee@example.com",
    initials: "NL",
    category: "suggestion",
    section: "materials",
    date: "2026-09-26T14:10:00Z",
    status: "pending",
    message: {
      zh: "能否增加材料维护周期的信息？除了购买价格，我也想了解长期使用和维护的成本。",
      en: "Could you add information about material maintenance schedules? I would like to understand long-term upkeep as well as the purchase price.",
    },
  },
];
export const fresh = () =>
  structuredClone(seeds).map((row) => ({ ...row, replies: row.replies || [] }));
