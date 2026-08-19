// dsh-data-visualization — 图表类型选择参考。纯 Node 知识库。
import { defineTool } from "@deepseek-ai/dsh-tools";

const name = "数据可视化";
const inject = ["tools"];

const CHARTS = [
  { id: "line", name: "折线图", en: "Line Chart", use: "展示随时间/连续变量的趋势与变化。", avoid: "类别过多、非连续数据。" },
  { id: "bar", name: "柱状图", en: "Bar Chart", use: "比较不同类别的数值大小。", avoid: "类别过多（改用横向/排行 top N）。" },
  { id: "hbar", name: "横向条形图", en: "Horizontal Bar", use: "类别名较长或类别很多时的排序比较。", avoid: "时间序列（应用折线）。" },
  { id: "stacked", name: "堆叠柱状图", en: "Stacked Bar", use: "展示部分与整体的构成，且需跨类别比较总量。", avoid: "分类过多导致难以比较。" },
  { id: "pie", name: "饼图", en: "Pie Chart", use: "展示占比构成（2-5 类）。", avoid: "类别 >5、数值接近、需精确比较。" },
  { id: "donut", name: "环形图", en: "Donut Chart", use: "饼图变体，中心可放总量/重点数字。", avoid: "同饼图，避免多类别。" },
  { id: "scatter", name: "散点图", en: "Scatter Plot", use: "展示两变量关系、相关性、离群点。", avoid: "单变量或类别数据。" },
  { id: "bubble", name: "气泡图", en: "Bubble Chart", use: "散点图 + 第三维（气泡大小）表示额外指标。", avoid: "数据点过多导致重叠。" },
  { id: "area", name: "面积图", en: "Area Chart", use: "强调趋势的量级与累积，展示总量变化。", avoid: "类别间的精确比较。" },
  { id: "heatmap", name: "热力图", en: "Heatmap", use: "二维矩阵的强度分布（时间×类别、地理密度）。", avoid: "需要精确数值的场景。" },
  { id: "histogram", name: "直方图", en: "Histogram", use: "展示连续数据的分布（频次）。", avoid: "类别数据（应用柱状）。" },
  { id: "radar", name: "雷达图", en: "Radar Chart", use: "多维度能力的综合对比。", avoid: "维度过多、形状误导。" },
];

const RULES = [
  "根据目标选图：比较→柱状、趋势→折线、构成→饼/堆叠、关系→散点、分布→直方。",
  "Y 轴从 0 开始（除趋势细微变化外），避免夸大差异。",
  "同类数据用同一颜色，突出项用强调色，其余用灰。",
  "优先用色盲安全配色（如 Okabe-Ito 8 色）。",
  "直接标注数值，减少网格线与图例的视觉噪音。",
  "饼图最多 5 类，按数值从大到小顺时针排列。",
];

async function apply(ctx, _config) {
  ctx.tools.register(defineTool({
    name: "list_chart_types",
    description: "列出常见图表类型（折线/柱状/横向条形/堆叠/饼/环形/散点/气泡/面积/热力/直方/雷达）的适用与避用场景，帮助选型。",
    parameters: {},
    output: {
      schema: {
        type: "object", additionalProperties: false,
        properties: {
          count: { type: "integer", required: true },
          charts: { type: "array", required: true, items: { type: "object", additionalProperties: false, properties: { id: { type: "string", required: true }, name: { type: "string", required: true }, en: { type: "string", required: true }, use: { type: "string", required: true }, avoid: { type: "string", required: true } } } },
        },
      },
      render: (_a, v) => [{ type: "text", text: v.charts.map((c) => `- ${c.name}（${c.en}）：${c.use} 避用：${c.avoid}`).join("\n") }],
    },
    execute: async () => ({ count: CHARTS.length, charts: CHARTS.map((c) => ({ ...c })) }),
  }));

  ctx.tools.register(defineTool({
    name: "chart_type_for_goal",
    description: "根据分析目标（比较/趋势/构成/关系/分布）推荐合适的图表类型。`goal` 传目标关键词或类型 id。",
    parameters: { goal: { type: "string", required: true, description: "分析目标：比较/趋势/构成/关系/分布，或图表名子串。" } },
    output: {
      schema: {
        type: "object", additionalProperties: false,
        properties: { goal: { type: "string", required: true }, recommendations: { type: "array", required: true, items: { type: "string" } }, note: { type: "string", required: true } },
      },
      render: (_a, v) => [{ type: "text", text: `目标「${v.goal}」推荐：${v.recommendations.join("、")}。\n${v.note}` }],
    },
    execute: async (args) => {
      const g = String(args.goal);
      const map = {
        比较: ["bar", "hbar", "stacked"],
        趋势: ["line", "area"],
        构成: ["pie", "donut", "stacked"],
        关系: ["scatter", "bubble"],
        分布: ["histogram", "heatmap"],
      };
      const hit = map[g];
      if (hit) {
        const names = hit.map((id) => CHARTS.find((c) => c.id === id).name);
        return { goal: g, recommendations: names, note: "建议优先选首个，其余为备选。" };
      }
      const c = CHARTS.find((x) => x.id === g || x.name.includes(g));
      if (c) return { goal: g, recommendations: [c.name], note: `${c.use}（避用：${c.avoid}）` };
      throw new Error(`无法识别目标：${g}（可用：比较/趋势/构成/关系/分布）`);
    },
  }));

  ctx.tools.register(defineTool({
    name: "chart_design_rules",
    description: "返回图表设计通用原则（按目标选图、Y 轴从 0、同色同类、色盲安全、直接标注、饼图≤5 类）。",
    parameters: {},
    output: {
      schema: {
        type: "object", additionalProperties: false,
        properties: { rules: { type: "array", required: true, items: { type: "string" } } },
      },
      render: (_a, v) => [{ type: "text", text: "图表设计原则：\n" + v.rules.map((r) => "  - " + r).join("\n") }],
    },
    execute: async () => ({ rules: RULES.map((r) => r) }),
  }));
}

export { apply, inject, name };
