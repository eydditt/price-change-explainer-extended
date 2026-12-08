export function runInTransaction(db,work){
  db.exec('BEGIN IMMEDIATE');
  try{
    const result=work();
    db.exec('COMMIT');
    return result;
  }catch(error){
    try{
      db.exec('ROLLBACK');
    }catch(rollbackError){
      throw new AggregateError([error,rollbackError],'Transaction failed and rollback also failed.');
    }
    throw error;
  }
}
