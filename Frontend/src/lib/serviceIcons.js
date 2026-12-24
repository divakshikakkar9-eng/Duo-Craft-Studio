import {
  BarChart3,
  Blocks,
  Code2,
  Cpu,
  FileText,
  Globe,
  Image,
  Layers,
  LifeBuoy,
  Megaphone,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Workflow,
} from 'lucide-react'

export const serviceIconMap = {
  Code2,
  Blocks,
  Workflow,
  BarChart3,
  Image,
  Search,
  ShoppingBag,
  LifeBuoy,
  FileText,
  Sparkles,
  Globe,
  ShieldCheck,
  Cpu,
  Layers,
  Megaphone,
}

export const serviceIconNames = Object.keys(serviceIconMap)

export function getServiceIcon(iconName) {
  return serviceIconMap[iconName] || Sparkles
}
