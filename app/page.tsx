import { usage } from "@/lib/data";
import Dashboard from "./dashboard";

export default function Page() {
  return <Dashboard data={usage} />;
}
