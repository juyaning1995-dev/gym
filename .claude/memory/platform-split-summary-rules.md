---
name: platform-all-vs-single-store-rules
description: Platform首页全部 vs 单门店两套展示逻辑（完整版）
metadata:
  type: project
---

# 平台端首页：全部 vs 单门店展示规则

**Why:** 全部状态是平台视角，单门店状态是门店视角，两套完全不同的模块展示。

**How to apply (全部 → 单门店对应模块):**

| 全部 | 单门店 | 方法 |
|---|---|---|
| 分账情况（标题+2×2）| 分账（无标题，3列）| splitSummary + v-if |
| 不显示 | 收入构成 | v-if activeStore !== '全部' |
| 渠道构成 | 渠道构成 | 共用 |
| 门店表现 | 教练表现 | v-if |
| 不显示 | 会员卡收入排行 top3 | v-if |
| 不显示 | 私教课程收入排行 top3 | v-if |

**关键约束：COACH-PANEL 之间禁用 v-else！**
全部模块用 `v-if="activeStore === '全部'"`，单店模块用 `v-if="activeStore !== '全部'"`。
Vue 的 v-else 匹配紧邻的前一个 v-if，中间插入任何元素都会导致绑定断裂，全部状态下 v-else 反向激活。

**文件分布：**
- platformStore.js: splitSummary, incomeBreakdown, channelBreakdown, storePerformance, coachPerformance, membershipRank, courseRank
- PlatformHome.vue: 全部用 v-if="activeStore === '全部'"，单店用 v-if="activeStore !== '全部'"
