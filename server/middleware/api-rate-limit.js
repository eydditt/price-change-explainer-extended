import { getRequestURL } from 'h3';
import { rateLimit } from '../utils/http.js';
export default defineEventHandler((event)=>{const p=getRequestURL(event).pathname;if(p.startsWith('/api/')&&p!=='/api/health')rateLimit(event,'api-global',180,60*1000);});
