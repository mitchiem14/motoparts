import { Gift, RotateCcw, XCircle, Truck } from "lucide-react";
import { PolicyIcon as PolicyIconName } from "@/lib/policies";

const ICONS = { gift: Gift, return: RotateCcw, cancel: XCircle, truck: Truck };

export function PolicyIcon({ name, size = 22 }: { name: PolicyIconName; size?: number }) {
  const Icon = ICONS[name];
  return <Icon size={size} />;
}
