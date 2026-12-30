import type { SvgIconComponent } from '@mui/icons-material'
import AddCircleOutline from '@mui/icons-material/AddCircleOutlined'
import BuildOutlined from '@mui/icons-material/BuildOutlined'
import SolarPowerOutlined from '@mui/icons-material/SolarPowerOutlined'
import type { NewProposal } from '../../api/types'

export type ProposalKind = NewProposal['kind']

export const proposalKinds: {
  value: ProposalKind
  label: string
  description: string
  icon: SvgIconComponent
}[] = [
  {
    value: 'solar',
    label: 'Solar',
    description: 'A new solar system: panels and an inverter, with a battery and extras if they want them.',
    icon: SolarPowerOutlined,
  },
  {
    value: 'addOn',
    label: 'Add-On',
    description: 'A battery on its own, or more equipment for a system they already have.',
    icon: AddCircleOutline,
  },
  {
    value: 'service',
    label: 'Service',
    description: 'Repairs or other work on a system they already have.',
    icon: BuildOutlined,
  },
]

export const kindNamed = (value: string | null) => proposalKinds.find((k) => k.value === value)
