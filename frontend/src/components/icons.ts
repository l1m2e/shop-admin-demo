import { h } from 'vue'
import type { FunctionalComponent } from 'vue'

/** Props accepted by every icon component exported from this module. */
export interface IconProps {
  /** Rendered width and height in px; the drawing scales with it. Defaults to 16. */
  size?: number
}

/** A functional component rendering an inline SVG icon. */
export type IconComponent = FunctionalComponent<IconProps>

/**
 * Builds an icon component from static stroke-path markup drawn on a 24×24 grid.
 * Icons use `currentColor`, so callers tint them with `color`; `size` scales the drawing.
 */
function createIcon(markup: string): IconComponent {
  return (props) =>
    h('svg', {
      width: props?.size ?? 16,
      height: props?.size ?? 16,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.8,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': true,
      innerHTML: markup,
    })
}

/** 仪表盘：2×2 dashboard grid. */
export const IconDashboard: IconComponent = createIcon(
  '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="4.2" rx="1.8"/><rect x="13.5" y="10.7" width="7" height="9.8" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/>',
)

/** 商品：boxed package. */
export const IconBox: IconComponent = createIcon(
  '<path d="M21 8.2v7.6l-9 4.8-9-4.8V8.2l9-4.8 9 4.8Z"/><path d="m3.3 7.5 8.7 4.7 8.7-4.7"/><path d="M12 12.2v8.4"/>',
)

/** 订单：receipt with torn bottom edge. */
export const IconList: IconComponent = createIcon(
  '<path d="M5 20.5V3.5h14v17l-2.33-1.5-2.34 1.5L12 19l-2.33 1.5L7.33 19 5 20.5Z"/><path d="M9 8.5h6"/><path d="M9 12h6"/><path d="M9 15.5h3.5"/>',
)

/** 统计：bar chart. */
export const IconChartBars: IconComponent = createIcon(
  '<path d="M3.5 20.5h17"/><path d="M6.5 16.5v4"/><path d="M12 10.5v10"/><path d="M17.5 13.5v7"/>',
)

/** 新建：plus. */
export const IconPlus: IconComponent = createIcon('<path d="M12 5v14"/><path d="M5 12h14"/>')

/** 刷新：circular arrow. */
export const IconRefresh: IconComponent = createIcon(
  '<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>',
)

/** 退出登录：door with outgoing arrow. */
export const IconLogout: IconComponent = createIcon(
  '<path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
)

/** 搜索：magnifier. */
export const IconSearch: IconComponent = createIcon(
  '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
)

/** 警告：triangle with exclamation mark. */
export const IconWarning: IconComponent = createIcon(
  '<path d="M10.3 4.1 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 4.1a2 2 0 0 0-3.4 0Z"/><path d="M12 9.5v4"/><path d="M12 17h.01"/>',
)

/** 销售额：coin with ¥ mark. */
export const IconCoin: IconComponent = createIcon(
  '<circle cx="12" cy="12" r="8.5"/><path d="m8.8 8 3.2 4.2L15.2 8"/><path d="M12 12.2v4.3"/><path d="M9.6 14.2h4.8"/>',
)

/** 待处理：clock. */
export const IconClock: IconComponent = createIcon(
  '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l2.8 1.8"/>',
)
