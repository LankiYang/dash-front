// Optional native macOS check. The runner creates an offscreen WebKit view
// with an in-memory website data store, then removes the local test binary.
import {mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
if(process.platform!=='darwin')throw Error('Requires macOS WebKit and Xcode Command Line Tools')
const dir=mkdtempSync(join(tmpdir(),'dcf-webkit-'))
try{
 const exe=join(dir,'smoke')
 execFileSync('xcrun',['clang','-fobjc-arc','-framework','Cocoa','-framework','WebKit','tools/test-webkit.m','-o',exe],{stdio:'inherit'})
 execFileSync(exe,[],{stdio:'inherit',timeout:105000})
}finally{rmSync(dir,{recursive:true,force:true})}
