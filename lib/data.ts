import source from "../public/service-usage.json";
import { cleanUsage } from "./usage";

export const usage = cleanUsage(source);
