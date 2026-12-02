import {
  HeadphonesIcon,
  KeyboardIcon,
  MonitorIcon,
  MouseIcon,
  SpeakerIcon,
  SquareIcon,
} from 'lucide-react';

const categoryIcons = {
  keyboards: KeyboardIcon,
  monitors: MonitorIcon,
  headphones: HeadphonesIcon,
  mousepads: SquareIcon,
  speakers: SpeakerIcon,
  mouses: MouseIcon,
};

type CategoryIconProps = {
  slug: string;
  size?: number;
  className?: string;
};

const CategoryIcon = ({ slug, size = 16, className }: CategoryIconProps) => {
  const Icon = categoryIcons[slug as keyof typeof categoryIcons] ?? SquareIcon;
  return <Icon size={size} className={className} />;
};

export default CategoryIcon;
