import { App } from './app'
import { Icon } from './components/ui'

interface PanelIconProps {
  size?: number
  active?: boolean
}

interface Slots {
  inject(name: string, register: () => void): void
  register(
    options: { name: string; id?: string; key?: string; order?: number; label?: () => string },
    component: typeof App | typeof PanelIcon,
  ): void
}

function PanelIcon({ size = 18, active }: PanelIconProps) {
  return (
    <span
      style={{ display: 'inline-flex', color: active ? 'var(--dsw-alias-brand-primary)' : 'currentColor' }}
    >
      <Icon name="world" size={size} />
    </span>
  )
}

export const plugin = {
  inject: ['slots'],
  apply({ slots }: { slots: Slots }) {
    slots.inject('sidebar.panellist', () =>
      slots.register(
        {
          name: 'sidebar.panellist',
          id: 'fiction',
          order: 30,
          label: () => '小说',
        },
        PanelIcon,
      ),
    )
    slots.inject('main', () => slots.register({ name: 'main', key: 'fiction' }, App))
  },
}
