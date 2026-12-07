import { articles } from '../lib/articles';
import { summarize } from '../lib/article-summary';
export async function GET() {
  return Response.json((await articles()).map(summarize));
}
