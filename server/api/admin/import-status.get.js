import { requireUser } from '../../utils/http.js';
import { getDb } from '../../utils/db.js';
export default defineEventHandler((event)=>{
  requireUser(event,['administrator']);
  const db=getDb();
  const latestRun=db.prepare('SELECT id,started_at AS startedAt,finished_at AS finishedAt,status,source_summary_json AS sourceSummary,summary_json AS summary,error_text AS error FROM import_runs ORDER BY started_at DESC LIMIT 1').get()||null;
  const warnings=latestRun?db.prepare('SELECT severity,code,message,source_ref AS sourceRef,created_at AS createdAt FROM data_import_warnings WHERE import_run_id=? ORDER BY id DESC LIMIT 100').all(latestRun.id):[];
  return {latestRun,warningCount:warnings.length,warnings};
});
