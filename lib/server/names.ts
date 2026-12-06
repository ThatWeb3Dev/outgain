import 'server-only';
const A = ['swift','quiet','lucky','bold','sharp','calm','wild','steady','clever','brave','sly','rapid','cool','prime','neat','keen'];
const B = ['otter','falcon','lynx','heron','badger','orca','raven','tiger','mantis','bison','gecko','koala','marten','puffin','cobra','yak'];
export function defaultUsername(wallet: string) {
  let h = 0;
  for (const ch of wallet) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return `${A[h % A.length]}-${B[(h >>> 4) % B.length]}-${wallet.slice(0, 3).toLowerCase()}`;
}
