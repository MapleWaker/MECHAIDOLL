// URLs, saves and exports use id. Only the public work number uses author and serial.
export const workNumber=({author,serial})=>author && serial ? author+'/'+String(serial).padStart(3,'0') : ''
export const isMachineId=id=>typeof id==='string' && /^[A-Z][A-Z0-9-]{1,9}$/.test(id) && id!=='INDEX'
export const isAuthor=name=>typeof name==='string' && name.length<=39 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)

export function validateIdentity(spec) {
  const {id,author,serial,derivedFrom}=spec
  if (!isMachineId(id)) throw Error('机体编号用 2 至 10 位大写字母、数字或短横线，以字母开头。INDEX 为首页保留')
  if (author!==undefined || serial!==undefined) {
    if (!isAuthor(author)) throw Error(id+' 需要公开署名，使用 1 至 39 位小写字母、数字或分隔用的短横线')
    if (!Number.isSafeInteger(serial) || serial<1) throw Error(id+' 的作者序号必须是正整数')
  }
  if (derivedFrom!==undefined && (!isMachineId(derivedFrom) || derivedFrom===id)) {
    throw Error(id+' 的来源必须是另一台机体的 ID')
  }
}
