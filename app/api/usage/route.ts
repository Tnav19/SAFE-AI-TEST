import { usage } from "@/lib/data";

export function GET() {
  return Response.json(usage);
}
