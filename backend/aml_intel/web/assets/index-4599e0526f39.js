var Kh=Object.defineProperty;var Qh=(t,s,n)=>s in t?Kh(t,s,{enumerable:!0,configurable:!0,writable:!0,value:n}):t[s]=n;var To=(t,s,n)=>Qh(t,typeof s!="symbol"?s+"":s,n);(function(){const s=document.createElement("link").relList;if(s&&s.supports&&s.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))a(i);new MutationObserver(i=>{for(const r of i)if(r.type==="childList")for(const l of r.addedNodes)l.tagName==="LINK"&&l.rel==="modulepreload"&&a(l)}).observe(document,{childList:!0,subtree:!0});function n(i){const r={};return i.integrity&&(r.integrity=i.integrity),i.referrerPolicy&&(r.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?r.credentials="include":i.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function a(i){if(i.ep)return;i.ep=!0;const r=n(i);fetch(i.href,r)}})();function Yh(t){return t&&t.__esModule&&Object.prototype.hasOwnProperty.call(t,"default")?t.default:t}var Yc={exports:{}},_i={},Gc={exports:{}},se={};/**
 * @license React
 * react.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var ia=Symbol.for("react.element"),Gh=Symbol.for("react.portal"),Jh=Symbol.for("react.fragment"),Xh=Symbol.for("react.strict_mode"),Zh=Symbol.for("react.profiler"),em=Symbol.for("react.provider"),tm=Symbol.for("react.context"),sm=Symbol.for("react.forward_ref"),nm=Symbol.for("react.suspense"),am=Symbol.for("react.memo"),im=Symbol.for("react.lazy"),Ao=Symbol.iterator;function rm(t){return t===null||typeof t!="object"?null:(t=Ao&&t[Ao]||t["@@iterator"],typeof t=="function"?t:null)}var Jc={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},Xc=Object.assign,Zc={};function dn(t,s,n){this.props=t,this.context=s,this.refs=Zc,this.updater=n||Jc}dn.prototype.isReactComponent={};dn.prototype.setState=function(t,s){if(typeof t!="object"&&typeof t!="function"&&t!=null)throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,t,s,"setState")};dn.prototype.forceUpdate=function(t){this.updater.enqueueForceUpdate(this,t,"forceUpdate")};function ed(){}ed.prototype=dn.prototype;function Nl(t,s,n){this.props=t,this.context=s,this.refs=Zc,this.updater=n||Jc}var Cl=Nl.prototype=new ed;Cl.constructor=Nl;Xc(Cl,dn.prototype);Cl.isPureReactComponent=!0;var Fo=Array.isArray,td=Object.prototype.hasOwnProperty,_l={current:null},sd={key:!0,ref:!0,__self:!0,__source:!0};function nd(t,s,n){var a,i={},r=null,l=null;if(s!=null)for(a in s.ref!==void 0&&(l=s.ref),s.key!==void 0&&(r=""+s.key),s)td.call(s,a)&&!sd.hasOwnProperty(a)&&(i[a]=s[a]);var c=arguments.length-2;if(c===1)i.children=n;else if(1<c){for(var o=Array(c),u=0;u<c;u++)o[u]=arguments[u+2];i.children=o}if(t&&t.defaultProps)for(a in c=t.defaultProps,c)i[a]===void 0&&(i[a]=c[a]);return{$$typeof:ia,type:t,key:r,ref:l,props:i,_owner:_l.current}}function lm(t,s){return{$$typeof:ia,type:t.type,key:s,ref:t.ref,props:t.props,_owner:t._owner}}function Sl(t){return typeof t=="object"&&t!==null&&t.$$typeof===ia}function om(t){var s={"=":"=0",":":"=2"};return"$"+t.replace(/[=:]/g,function(n){return s[n]})}var Mo=/\/+/g;function Yi(t,s){return typeof t=="object"&&t!==null&&t.key!=null?om(""+t.key):s.toString(36)}function $a(t,s,n,a,i){var r=typeof t;(r==="undefined"||r==="boolean")&&(t=null);var l=!1;if(t===null)l=!0;else switch(r){case"string":case"number":l=!0;break;case"object":switch(t.$$typeof){case ia:case Gh:l=!0}}if(l)return l=t,i=i(l),t=a===""?"."+Yi(l,0):a,Fo(i)?(n="",t!=null&&(n=t.replace(Mo,"$&/")+"/"),$a(i,s,n,"",function(u){return u})):i!=null&&(Sl(i)&&(i=lm(i,n+(!i.key||l&&l.key===i.key?"":(""+i.key).replace(Mo,"$&/")+"/")+t)),s.push(i)),1;if(l=0,a=a===""?".":a+":",Fo(t))for(var c=0;c<t.length;c++){r=t[c];var o=a+Yi(r,c);l+=$a(r,s,n,o,i)}else if(o=rm(t),typeof o=="function")for(t=o.call(t),c=0;!(r=t.next()).done;)r=r.value,o=a+Yi(r,c++),l+=$a(r,s,n,o,i);else if(r==="object")throw s=String(t),Error("Objects are not valid as a React child (found: "+(s==="[object Object]"?"object with keys {"+Object.keys(t).join(", ")+"}":s)+"). If you meant to render a collection of children, use an array instead.");return l}function pa(t,s,n){if(t==null)return t;var a=[],i=0;return $a(t,a,"","",function(r){return s.call(n,r,i++)}),a}function cm(t){if(t._status===-1){var s=t._result;s=s(),s.then(function(n){(t._status===0||t._status===-1)&&(t._status=1,t._result=n)},function(n){(t._status===0||t._status===-1)&&(t._status=2,t._result=n)}),t._status===-1&&(t._status=0,t._result=s)}if(t._status===1)return t._result.default;throw t._result}var De={current:null},za={transition:null},dm={ReactCurrentDispatcher:De,ReactCurrentBatchConfig:za,ReactCurrentOwner:_l};function ad(){throw Error("act(...) is not supported in production builds of React.")}se.Children={map:pa,forEach:function(t,s,n){pa(t,function(){s.apply(this,arguments)},n)},count:function(t){var s=0;return pa(t,function(){s++}),s},toArray:function(t){return pa(t,function(s){return s})||[]},only:function(t){if(!Sl(t))throw Error("React.Children.only expected to receive a single React element child.");return t}};se.Component=dn;se.Fragment=Jh;se.Profiler=Zh;se.PureComponent=Nl;se.StrictMode=Xh;se.Suspense=nm;se.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=dm;se.act=ad;se.cloneElement=function(t,s,n){if(t==null)throw Error("React.cloneElement(...): The argument must be a React element, but you passed "+t+".");var a=Xc({},t.props),i=t.key,r=t.ref,l=t._owner;if(s!=null){if(s.ref!==void 0&&(r=s.ref,l=_l.current),s.key!==void 0&&(i=""+s.key),t.type&&t.type.defaultProps)var c=t.type.defaultProps;for(o in s)td.call(s,o)&&!sd.hasOwnProperty(o)&&(a[o]=s[o]===void 0&&c!==void 0?c[o]:s[o])}var o=arguments.length-2;if(o===1)a.children=n;else if(1<o){c=Array(o);for(var u=0;u<o;u++)c[u]=arguments[u+2];a.children=c}return{$$typeof:ia,type:t.type,key:i,ref:r,props:a,_owner:l}};se.createContext=function(t){return t={$$typeof:tm,_currentValue:t,_currentValue2:t,_threadCount:0,Provider:null,Consumer:null,_defaultValue:null,_globalName:null},t.Provider={$$typeof:em,_context:t},t.Consumer=t};se.createElement=nd;se.createFactory=function(t){var s=nd.bind(null,t);return s.type=t,s};se.createRef=function(){return{current:null}};se.forwardRef=function(t){return{$$typeof:sm,render:t}};se.isValidElement=Sl;se.lazy=function(t){return{$$typeof:im,_payload:{_status:-1,_result:t},_init:cm}};se.memo=function(t,s){return{$$typeof:am,type:t,compare:s===void 0?null:s}};se.startTransition=function(t){var s=za.transition;za.transition={};try{t()}finally{za.transition=s}};se.unstable_act=ad;se.useCallback=function(t,s){return De.current.useCallback(t,s)};se.useContext=function(t){return De.current.useContext(t)};se.useDebugValue=function(){};se.useDeferredValue=function(t){return De.current.useDeferredValue(t)};se.useEffect=function(t,s){return De.current.useEffect(t,s)};se.useId=function(){return De.current.useId()};se.useImperativeHandle=function(t,s,n){return De.current.useImperativeHandle(t,s,n)};se.useInsertionEffect=function(t,s){return De.current.useInsertionEffect(t,s)};se.useLayoutEffect=function(t,s){return De.current.useLayoutEffect(t,s)};se.useMemo=function(t,s){return De.current.useMemo(t,s)};se.useReducer=function(t,s,n){return De.current.useReducer(t,s,n)};se.useRef=function(t){return De.current.useRef(t)};se.useState=function(t){return De.current.useState(t)};se.useSyncExternalStore=function(t,s,n){return De.current.useSyncExternalStore(t,s,n)};se.useTransition=function(){return De.current.useTransition()};se.version="18.3.1";Gc.exports=se;var f=Gc.exports;const As=Yh(f);/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var um=f,hm=Symbol.for("react.element"),mm=Symbol.for("react.fragment"),pm=Object.prototype.hasOwnProperty,fm=um.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner,xm={key:!0,ref:!0,__self:!0,__source:!0};function id(t,s,n){var a,i={},r=null,l=null;n!==void 0&&(r=""+n),s.key!==void 0&&(r=""+s.key),s.ref!==void 0&&(l=s.ref);for(a in s)pm.call(s,a)&&!xm.hasOwnProperty(a)&&(i[a]=s[a]);if(t&&t.defaultProps)for(a in s=t.defaultProps,s)i[a]===void 0&&(i[a]=s[a]);return{$$typeof:hm,type:t,key:r,ref:l,props:i,_owner:fm.current}}_i.Fragment=mm;_i.jsx=id;_i.jsxs=id;Yc.exports=_i;var e=Yc.exports,rd={exports:{}},et={},ld={exports:{}},od={};/**
 * @license React
 * scheduler.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */(function(t){function s(M,N){var D=M.length;M.push(N);e:for(;0<D;){var J=D-1>>>1,ae=M[J];if(0<i(ae,N))M[J]=N,M[D]=ae,D=J;else break e}}function n(M){return M.length===0?null:M[0]}function a(M){if(M.length===0)return null;var N=M[0],D=M.pop();if(D!==N){M[0]=D;e:for(var J=0,ae=M.length,W=ae>>>1;J<W;){var Z=2*(J+1)-1,ne=M[Z],ie=Z+1,F=M[ie];if(0>i(ne,D))ie<ae&&0>i(F,ne)?(M[J]=F,M[ie]=D,J=ie):(M[J]=ne,M[Z]=D,J=Z);else if(ie<ae&&0>i(F,D))M[J]=F,M[ie]=D,J=ie;else break e}}return N}function i(M,N){var D=M.sortIndex-N.sortIndex;return D!==0?D:M.id-N.id}if(typeof performance=="object"&&typeof performance.now=="function"){var r=performance;t.unstable_now=function(){return r.now()}}else{var l=Date,c=l.now();t.unstable_now=function(){return l.now()-c}}var o=[],u=[],p=1,m=null,d=3,v=!1,h=!1,x=!1,g=typeof setTimeout=="function"?setTimeout:null,j=typeof clearTimeout=="function"?clearTimeout:null,w=typeof setImmediate<"u"?setImmediate:null;typeof navigator<"u"&&navigator.scheduling!==void 0&&navigator.scheduling.isInputPending!==void 0&&navigator.scheduling.isInputPending.bind(navigator.scheduling);function k(M){for(var N=n(u);N!==null;){if(N.callback===null)a(u);else if(N.startTime<=M)a(u),N.sortIndex=N.expirationTime,s(o,N);else break;N=n(u)}}function y(M){if(x=!1,k(M),!h)if(n(o)!==null)h=!0,O(b);else{var N=n(u);N!==null&&Q(y,N.startTime-M)}}function b(M,N){h=!1,x&&(x=!1,j(P),P=-1),v=!0;var D=d;try{for(k(N),m=n(o);m!==null&&(!(m.expirationTime>N)||M&&!R());){var J=m.callback;if(typeof J=="function"){m.callback=null,d=m.priorityLevel;var ae=J(m.expirationTime<=N);N=t.unstable_now(),typeof ae=="function"?m.callback=ae:m===n(o)&&a(o),k(N)}else a(o);m=n(o)}if(m!==null)var W=!0;else{var Z=n(u);Z!==null&&Q(y,Z.startTime-N),W=!1}return W}finally{m=null,d=D,v=!1}}var _=!1,T=null,P=-1,H=5,E=-1;function R(){return!(t.unstable_now()-E<H)}function L(){if(T!==null){var M=t.unstable_now();E=M;var N=!0;try{N=T(!0,M)}finally{N?ee():(_=!1,T=null)}}else _=!1}var ee;if(typeof w=="function")ee=function(){w(L)};else if(typeof MessageChannel<"u"){var ce=new MessageChannel,A=ce.port2;ce.port1.onmessage=L,ee=function(){A.postMessage(null)}}else ee=function(){g(L,0)};function O(M){T=M,_||(_=!0,ee())}function Q(M,N){P=g(function(){M(t.unstable_now())},N)}t.unstable_IdlePriority=5,t.unstable_ImmediatePriority=1,t.unstable_LowPriority=4,t.unstable_NormalPriority=3,t.unstable_Profiling=null,t.unstable_UserBlockingPriority=2,t.unstable_cancelCallback=function(M){M.callback=null},t.unstable_continueExecution=function(){h||v||(h=!0,O(b))},t.unstable_forceFrameRate=function(M){0>M||125<M?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):H=0<M?Math.floor(1e3/M):5},t.unstable_getCurrentPriorityLevel=function(){return d},t.unstable_getFirstCallbackNode=function(){return n(o)},t.unstable_next=function(M){switch(d){case 1:case 2:case 3:var N=3;break;default:N=d}var D=d;d=N;try{return M()}finally{d=D}},t.unstable_pauseExecution=function(){},t.unstable_requestPaint=function(){},t.unstable_runWithPriority=function(M,N){switch(M){case 1:case 2:case 3:case 4:case 5:break;default:M=3}var D=d;d=M;try{return N()}finally{d=D}},t.unstable_scheduleCallback=function(M,N,D){var J=t.unstable_now();switch(typeof D=="object"&&D!==null?(D=D.delay,D=typeof D=="number"&&0<D?J+D:J):D=J,M){case 1:var ae=-1;break;case 2:ae=250;break;case 5:ae=1073741823;break;case 4:ae=1e4;break;default:ae=5e3}return ae=D+ae,M={id:p++,callback:N,priorityLevel:M,startTime:D,expirationTime:ae,sortIndex:-1},D>J?(M.sortIndex=D,s(u,M),n(o)===null&&M===n(u)&&(x?(j(P),P=-1):x=!0,Q(y,D-J))):(M.sortIndex=ae,s(o,M),h||v||(h=!0,O(b))),M},t.unstable_shouldYield=R,t.unstable_wrapCallback=function(M){var N=d;return function(){var D=d;d=N;try{return M.apply(this,arguments)}finally{d=D}}}})(od);ld.exports=od;var gm=ld.exports;/**
 * @license React
 * react-dom.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var ym=f,Je=gm;function U(t){for(var s="https://reactjs.org/docs/error-decoder.html?invariant="+t,n=1;n<arguments.length;n++)s+="&args[]="+encodeURIComponent(arguments[n]);return"Minified React error #"+t+"; visit "+s+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}var cd=new Set,In={};function Fs(t,s){tn(t,s),tn(t+"Capture",s)}function tn(t,s){for(In[t]=s,t=0;t<s.length;t++)cd.add(s[t])}var Rt=!(typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"),_r=Object.prototype.hasOwnProperty,jm=/^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/,Ro={},Po={};function vm(t){return _r.call(Po,t)?!0:_r.call(Ro,t)?!1:jm.test(t)?Po[t]=!0:(Ro[t]=!0,!1)}function wm(t,s,n,a){if(n!==null&&n.type===0)return!1;switch(typeof s){case"function":case"symbol":return!0;case"boolean":return a?!1:n!==null?!n.acceptsBooleans:(t=t.toLowerCase().slice(0,5),t!=="data-"&&t!=="aria-");default:return!1}}function km(t,s,n,a){if(s===null||typeof s>"u"||wm(t,s,n,a))return!0;if(a)return!1;if(n!==null)switch(n.type){case 3:return!s;case 4:return s===!1;case 5:return isNaN(s);case 6:return isNaN(s)||1>s}return!1}function Ue(t,s,n,a,i,r,l){this.acceptsBooleans=s===2||s===3||s===4,this.attributeName=a,this.attributeNamespace=i,this.mustUseProperty=n,this.propertyName=t,this.type=s,this.sanitizeURL=r,this.removeEmptyString=l}var Re={};"children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(t){Re[t]=new Ue(t,0,!1,t,null,!1,!1)});[["acceptCharset","accept-charset"],["className","class"],["htmlFor","for"],["httpEquiv","http-equiv"]].forEach(function(t){var s=t[0];Re[s]=new Ue(s,1,!1,t[1],null,!1,!1)});["contentEditable","draggable","spellCheck","value"].forEach(function(t){Re[t]=new Ue(t,2,!1,t.toLowerCase(),null,!1,!1)});["autoReverse","externalResourcesRequired","focusable","preserveAlpha"].forEach(function(t){Re[t]=new Ue(t,2,!1,t,null,!1,!1)});"allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(t){Re[t]=new Ue(t,3,!1,t.toLowerCase(),null,!1,!1)});["checked","multiple","muted","selected"].forEach(function(t){Re[t]=new Ue(t,3,!0,t,null,!1,!1)});["capture","download"].forEach(function(t){Re[t]=new Ue(t,4,!1,t,null,!1,!1)});["cols","rows","size","span"].forEach(function(t){Re[t]=new Ue(t,6,!1,t,null,!1,!1)});["rowSpan","start"].forEach(function(t){Re[t]=new Ue(t,5,!1,t.toLowerCase(),null,!1,!1)});var El=/[\-:]([a-z])/g;function Tl(t){return t[1].toUpperCase()}"accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(t){var s=t.replace(El,Tl);Re[s]=new Ue(s,1,!1,t,null,!1,!1)});"xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(t){var s=t.replace(El,Tl);Re[s]=new Ue(s,1,!1,t,"http://www.w3.org/1999/xlink",!1,!1)});["xml:base","xml:lang","xml:space"].forEach(function(t){var s=t.replace(El,Tl);Re[s]=new Ue(s,1,!1,t,"http://www.w3.org/XML/1998/namespace",!1,!1)});["tabIndex","crossOrigin"].forEach(function(t){Re[t]=new Ue(t,1,!1,t.toLowerCase(),null,!1,!1)});Re.xlinkHref=new Ue("xlinkHref",1,!1,"xlink:href","http://www.w3.org/1999/xlink",!0,!1);["src","href","action","formAction"].forEach(function(t){Re[t]=new Ue(t,1,!1,t.toLowerCase(),null,!0,!0)});function Al(t,s,n,a){var i=Re.hasOwnProperty(s)?Re[s]:null;(i!==null?i.type!==0:a||!(2<s.length)||s[0]!=="o"&&s[0]!=="O"||s[1]!=="n"&&s[1]!=="N")&&(km(s,n,i,a)&&(n=null),a||i===null?vm(s)&&(n===null?t.removeAttribute(s):t.setAttribute(s,""+n)):i.mustUseProperty?t[i.propertyName]=n===null?i.type===3?!1:"":n:(s=i.attributeName,a=i.attributeNamespace,n===null?t.removeAttribute(s):(i=i.type,n=i===3||i===4&&n===!0?"":""+n,a?t.setAttributeNS(a,s,n):t.setAttribute(s,n))))}var Dt=ym.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED,fa=Symbol.for("react.element"),Os=Symbol.for("react.portal"),Ls=Symbol.for("react.fragment"),Fl=Symbol.for("react.strict_mode"),Sr=Symbol.for("react.profiler"),dd=Symbol.for("react.provider"),ud=Symbol.for("react.context"),Ml=Symbol.for("react.forward_ref"),Er=Symbol.for("react.suspense"),Tr=Symbol.for("react.suspense_list"),Rl=Symbol.for("react.memo"),Ht=Symbol.for("react.lazy"),hd=Symbol.for("react.offscreen"),$o=Symbol.iterator;function fn(t){return t===null||typeof t!="object"?null:(t=$o&&t[$o]||t["@@iterator"],typeof t=="function"?t:null)}var ke=Object.assign,Gi;function Cn(t){if(Gi===void 0)try{throw Error()}catch(n){var s=n.stack.trim().match(/\n( *(at )?)/);Gi=s&&s[1]||""}return`
`+Gi+t}var Ji=!1;function Xi(t,s){if(!t||Ji)return"";Ji=!0;var n=Error.prepareStackTrace;Error.prepareStackTrace=void 0;try{if(s)if(s=function(){throw Error()},Object.defineProperty(s.prototype,"props",{set:function(){throw Error()}}),typeof Reflect=="object"&&Reflect.construct){try{Reflect.construct(s,[])}catch(u){var a=u}Reflect.construct(t,[],s)}else{try{s.call()}catch(u){a=u}t.call(s.prototype)}else{try{throw Error()}catch(u){a=u}t()}}catch(u){if(u&&a&&typeof u.stack=="string"){for(var i=u.stack.split(`
`),r=a.stack.split(`
`),l=i.length-1,c=r.length-1;1<=l&&0<=c&&i[l]!==r[c];)c--;for(;1<=l&&0<=c;l--,c--)if(i[l]!==r[c]){if(l!==1||c!==1)do if(l--,c--,0>c||i[l]!==r[c]){var o=`
`+i[l].replace(" at new "," at ");return t.displayName&&o.includes("<anonymous>")&&(o=o.replace("<anonymous>",t.displayName)),o}while(1<=l&&0<=c);break}}}finally{Ji=!1,Error.prepareStackTrace=n}return(t=t?t.displayName||t.name:"")?Cn(t):""}function bm(t){switch(t.tag){case 5:return Cn(t.type);case 16:return Cn("Lazy");case 13:return Cn("Suspense");case 19:return Cn("SuspenseList");case 0:case 2:case 15:return t=Xi(t.type,!1),t;case 11:return t=Xi(t.type.render,!1),t;case 1:return t=Xi(t.type,!0),t;default:return""}}function Ar(t){if(t==null)return null;if(typeof t=="function")return t.displayName||t.name||null;if(typeof t=="string")return t;switch(t){case Ls:return"Fragment";case Os:return"Portal";case Sr:return"Profiler";case Fl:return"StrictMode";case Er:return"Suspense";case Tr:return"SuspenseList"}if(typeof t=="object")switch(t.$$typeof){case ud:return(t.displayName||"Context")+".Consumer";case dd:return(t._context.displayName||"Context")+".Provider";case Ml:var s=t.render;return t=t.displayName,t||(t=s.displayName||s.name||"",t=t!==""?"ForwardRef("+t+")":"ForwardRef"),t;case Rl:return s=t.displayName||null,s!==null?s:Ar(t.type)||"Memo";case Ht:s=t._payload,t=t._init;try{return Ar(t(s))}catch{}}return null}function Nm(t){var s=t.type;switch(t.tag){case 24:return"Cache";case 9:return(s.displayName||"Context")+".Consumer";case 10:return(s._context.displayName||"Context")+".Provider";case 18:return"DehydratedFragment";case 11:return t=s.render,t=t.displayName||t.name||"",s.displayName||(t!==""?"ForwardRef("+t+")":"ForwardRef");case 7:return"Fragment";case 5:return s;case 4:return"Portal";case 3:return"Root";case 6:return"Text";case 16:return Ar(s);case 8:return s===Fl?"StrictMode":"Mode";case 22:return"Offscreen";case 12:return"Profiler";case 21:return"Scope";case 13:return"Suspense";case 19:return"SuspenseList";case 25:return"TracingMarker";case 1:case 0:case 17:case 2:case 14:case 15:if(typeof s=="function")return s.displayName||s.name||null;if(typeof s=="string")return s}return null}function ns(t){switch(typeof t){case"boolean":case"number":case"string":case"undefined":return t;case"object":return t;default:return""}}function md(t){var s=t.type;return(t=t.nodeName)&&t.toLowerCase()==="input"&&(s==="checkbox"||s==="radio")}function Cm(t){var s=md(t)?"checked":"value",n=Object.getOwnPropertyDescriptor(t.constructor.prototype,s),a=""+t[s];if(!t.hasOwnProperty(s)&&typeof n<"u"&&typeof n.get=="function"&&typeof n.set=="function"){var i=n.get,r=n.set;return Object.defineProperty(t,s,{configurable:!0,get:function(){return i.call(this)},set:function(l){a=""+l,r.call(this,l)}}),Object.defineProperty(t,s,{enumerable:n.enumerable}),{getValue:function(){return a},setValue:function(l){a=""+l},stopTracking:function(){t._valueTracker=null,delete t[s]}}}}function xa(t){t._valueTracker||(t._valueTracker=Cm(t))}function pd(t){if(!t)return!1;var s=t._valueTracker;if(!s)return!0;var n=s.getValue(),a="";return t&&(a=md(t)?t.checked?"true":"false":t.value),t=a,t!==n?(s.setValue(t),!0):!1}function Qa(t){if(t=t||(typeof document<"u"?document:void 0),typeof t>"u")return null;try{return t.activeElement||t.body}catch{return t.body}}function Fr(t,s){var n=s.checked;return ke({},s,{defaultChecked:void 0,defaultValue:void 0,value:void 0,checked:n??t._wrapperState.initialChecked})}function zo(t,s){var n=s.defaultValue==null?"":s.defaultValue,a=s.checked!=null?s.checked:s.defaultChecked;n=ns(s.value!=null?s.value:n),t._wrapperState={initialChecked:a,initialValue:n,controlled:s.type==="checkbox"||s.type==="radio"?s.checked!=null:s.value!=null}}function fd(t,s){s=s.checked,s!=null&&Al(t,"checked",s,!1)}function Mr(t,s){fd(t,s);var n=ns(s.value),a=s.type;if(n!=null)a==="number"?(n===0&&t.value===""||t.value!=n)&&(t.value=""+n):t.value!==""+n&&(t.value=""+n);else if(a==="submit"||a==="reset"){t.removeAttribute("value");return}s.hasOwnProperty("value")?Rr(t,s.type,n):s.hasOwnProperty("defaultValue")&&Rr(t,s.type,ns(s.defaultValue)),s.checked==null&&s.defaultChecked!=null&&(t.defaultChecked=!!s.defaultChecked)}function Oo(t,s,n){if(s.hasOwnProperty("value")||s.hasOwnProperty("defaultValue")){var a=s.type;if(!(a!=="submit"&&a!=="reset"||s.value!==void 0&&s.value!==null))return;s=""+t._wrapperState.initialValue,n||s===t.value||(t.value=s),t.defaultValue=s}n=t.name,n!==""&&(t.name=""),t.defaultChecked=!!t._wrapperState.initialChecked,n!==""&&(t.name=n)}function Rr(t,s,n){(s!=="number"||Qa(t.ownerDocument)!==t)&&(n==null?t.defaultValue=""+t._wrapperState.initialValue:t.defaultValue!==""+n&&(t.defaultValue=""+n))}var _n=Array.isArray;function Ys(t,s,n,a){if(t=t.options,s){s={};for(var i=0;i<n.length;i++)s["$"+n[i]]=!0;for(n=0;n<t.length;n++)i=s.hasOwnProperty("$"+t[n].value),t[n].selected!==i&&(t[n].selected=i),i&&a&&(t[n].defaultSelected=!0)}else{for(n=""+ns(n),s=null,i=0;i<t.length;i++){if(t[i].value===n){t[i].selected=!0,a&&(t[i].defaultSelected=!0);return}s!==null||t[i].disabled||(s=t[i])}s!==null&&(s.selected=!0)}}function Pr(t,s){if(s.dangerouslySetInnerHTML!=null)throw Error(U(91));return ke({},s,{value:void 0,defaultValue:void 0,children:""+t._wrapperState.initialValue})}function Lo(t,s){var n=s.value;if(n==null){if(n=s.children,s=s.defaultValue,n!=null){if(s!=null)throw Error(U(92));if(_n(n)){if(1<n.length)throw Error(U(93));n=n[0]}s=n}s==null&&(s=""),n=s}t._wrapperState={initialValue:ns(n)}}function xd(t,s){var n=ns(s.value),a=ns(s.defaultValue);n!=null&&(n=""+n,n!==t.value&&(t.value=n),s.defaultValue==null&&t.defaultValue!==n&&(t.defaultValue=n)),a!=null&&(t.defaultValue=""+a)}function Io(t){var s=t.textContent;s===t._wrapperState.initialValue&&s!==""&&s!==null&&(t.value=s)}function gd(t){switch(t){case"svg":return"http://www.w3.org/2000/svg";case"math":return"http://www.w3.org/1998/Math/MathML";default:return"http://www.w3.org/1999/xhtml"}}function $r(t,s){return t==null||t==="http://www.w3.org/1999/xhtml"?gd(s):t==="http://www.w3.org/2000/svg"&&s==="foreignObject"?"http://www.w3.org/1999/xhtml":t}var ga,yd=function(t){return typeof MSApp<"u"&&MSApp.execUnsafeLocalFunction?function(s,n,a,i){MSApp.execUnsafeLocalFunction(function(){return t(s,n,a,i)})}:t}(function(t,s){if(t.namespaceURI!=="http://www.w3.org/2000/svg"||"innerHTML"in t)t.innerHTML=s;else{for(ga=ga||document.createElement("div"),ga.innerHTML="<svg>"+s.valueOf().toString()+"</svg>",s=ga.firstChild;t.firstChild;)t.removeChild(t.firstChild);for(;s.firstChild;)t.appendChild(s.firstChild)}});function Dn(t,s){if(s){var n=t.firstChild;if(n&&n===t.lastChild&&n.nodeType===3){n.nodeValue=s;return}}t.textContent=s}var Tn={animationIterationCount:!0,aspectRatio:!0,borderImageOutset:!0,borderImageSlice:!0,borderImageWidth:!0,boxFlex:!0,boxFlexGroup:!0,boxOrdinalGroup:!0,columnCount:!0,columns:!0,flex:!0,flexGrow:!0,flexPositive:!0,flexShrink:!0,flexNegative:!0,flexOrder:!0,gridArea:!0,gridRow:!0,gridRowEnd:!0,gridRowSpan:!0,gridRowStart:!0,gridColumn:!0,gridColumnEnd:!0,gridColumnSpan:!0,gridColumnStart:!0,fontWeight:!0,lineClamp:!0,lineHeight:!0,opacity:!0,order:!0,orphans:!0,tabSize:!0,widows:!0,zIndex:!0,zoom:!0,fillOpacity:!0,floodOpacity:!0,stopOpacity:!0,strokeDasharray:!0,strokeDashoffset:!0,strokeMiterlimit:!0,strokeOpacity:!0,strokeWidth:!0},_m=["Webkit","ms","Moz","O"];Object.keys(Tn).forEach(function(t){_m.forEach(function(s){s=s+t.charAt(0).toUpperCase()+t.substring(1),Tn[s]=Tn[t]})});function jd(t,s,n){return s==null||typeof s=="boolean"||s===""?"":n||typeof s!="number"||s===0||Tn.hasOwnProperty(t)&&Tn[t]?(""+s).trim():s+"px"}function vd(t,s){t=t.style;for(var n in s)if(s.hasOwnProperty(n)){var a=n.indexOf("--")===0,i=jd(n,s[n],a);n==="float"&&(n="cssFloat"),a?t.setProperty(n,i):t[n]=i}}var Sm=ke({menuitem:!0},{area:!0,base:!0,br:!0,col:!0,embed:!0,hr:!0,img:!0,input:!0,keygen:!0,link:!0,meta:!0,param:!0,source:!0,track:!0,wbr:!0});function zr(t,s){if(s){if(Sm[t]&&(s.children!=null||s.dangerouslySetInnerHTML!=null))throw Error(U(137,t));if(s.dangerouslySetInnerHTML!=null){if(s.children!=null)throw Error(U(60));if(typeof s.dangerouslySetInnerHTML!="object"||!("__html"in s.dangerouslySetInnerHTML))throw Error(U(61))}if(s.style!=null&&typeof s.style!="object")throw Error(U(62))}}function Or(t,s){if(t.indexOf("-")===-1)return typeof s.is=="string";switch(t){case"annotation-xml":case"color-profile":case"font-face":case"font-face-src":case"font-face-uri":case"font-face-format":case"font-face-name":case"missing-glyph":return!1;default:return!0}}var Lr=null;function Pl(t){return t=t.target||t.srcElement||window,t.correspondingUseElement&&(t=t.correspondingUseElement),t.nodeType===3?t.parentNode:t}var Ir=null,Gs=null,Js=null;function Do(t){if(t=oa(t)){if(typeof Ir!="function")throw Error(U(280));var s=t.stateNode;s&&(s=Fi(s),Ir(t.stateNode,t.type,s))}}function wd(t){Gs?Js?Js.push(t):Js=[t]:Gs=t}function kd(){if(Gs){var t=Gs,s=Js;if(Js=Gs=null,Do(t),s)for(t=0;t<s.length;t++)Do(s[t])}}function bd(t,s){return t(s)}function Nd(){}var Zi=!1;function Cd(t,s,n){if(Zi)return t(s,n);Zi=!0;try{return bd(t,s,n)}finally{Zi=!1,(Gs!==null||Js!==null)&&(Nd(),kd())}}function Un(t,s){var n=t.stateNode;if(n===null)return null;var a=Fi(n);if(a===null)return null;n=a[s];e:switch(s){case"onClick":case"onClickCapture":case"onDoubleClick":case"onDoubleClickCapture":case"onMouseDown":case"onMouseDownCapture":case"onMouseMove":case"onMouseMoveCapture":case"onMouseUp":case"onMouseUpCapture":case"onMouseEnter":(a=!a.disabled)||(t=t.type,a=!(t==="button"||t==="input"||t==="select"||t==="textarea")),t=!a;break e;default:t=!1}if(t)return null;if(n&&typeof n!="function")throw Error(U(231,s,typeof n));return n}var Dr=!1;if(Rt)try{var xn={};Object.defineProperty(xn,"passive",{get:function(){Dr=!0}}),window.addEventListener("test",xn,xn),window.removeEventListener("test",xn,xn)}catch{Dr=!1}function Em(t,s,n,a,i,r,l,c,o){var u=Array.prototype.slice.call(arguments,3);try{s.apply(n,u)}catch(p){this.onError(p)}}var An=!1,Ya=null,Ga=!1,Ur=null,Tm={onError:function(t){An=!0,Ya=t}};function Am(t,s,n,a,i,r,l,c,o){An=!1,Ya=null,Em.apply(Tm,arguments)}function Fm(t,s,n,a,i,r,l,c,o){if(Am.apply(this,arguments),An){if(An){var u=Ya;An=!1,Ya=null}else throw Error(U(198));Ga||(Ga=!0,Ur=u)}}function Ms(t){var s=t,n=t;if(t.alternate)for(;s.return;)s=s.return;else{t=s;do s=t,s.flags&4098&&(n=s.return),t=s.return;while(t)}return s.tag===3?n:null}function _d(t){if(t.tag===13){var s=t.memoizedState;if(s===null&&(t=t.alternate,t!==null&&(s=t.memoizedState)),s!==null)return s.dehydrated}return null}function Uo(t){if(Ms(t)!==t)throw Error(U(188))}function Mm(t){var s=t.alternate;if(!s){if(s=Ms(t),s===null)throw Error(U(188));return s!==t?null:t}for(var n=t,a=s;;){var i=n.return;if(i===null)break;var r=i.alternate;if(r===null){if(a=i.return,a!==null){n=a;continue}break}if(i.child===r.child){for(r=i.child;r;){if(r===n)return Uo(i),t;if(r===a)return Uo(i),s;r=r.sibling}throw Error(U(188))}if(n.return!==a.return)n=i,a=r;else{for(var l=!1,c=i.child;c;){if(c===n){l=!0,n=i,a=r;break}if(c===a){l=!0,a=i,n=r;break}c=c.sibling}if(!l){for(c=r.child;c;){if(c===n){l=!0,n=r,a=i;break}if(c===a){l=!0,a=r,n=i;break}c=c.sibling}if(!l)throw Error(U(189))}}if(n.alternate!==a)throw Error(U(190))}if(n.tag!==3)throw Error(U(188));return n.stateNode.current===n?t:s}function Sd(t){return t=Mm(t),t!==null?Ed(t):null}function Ed(t){if(t.tag===5||t.tag===6)return t;for(t=t.child;t!==null;){var s=Ed(t);if(s!==null)return s;t=t.sibling}return null}var Td=Je.unstable_scheduleCallback,Bo=Je.unstable_cancelCallback,Rm=Je.unstable_shouldYield,Pm=Je.unstable_requestPaint,Ne=Je.unstable_now,$m=Je.unstable_getCurrentPriorityLevel,$l=Je.unstable_ImmediatePriority,Ad=Je.unstable_UserBlockingPriority,Ja=Je.unstable_NormalPriority,zm=Je.unstable_LowPriority,Fd=Je.unstable_IdlePriority,Si=null,bt=null;function Om(t){if(bt&&typeof bt.onCommitFiberRoot=="function")try{bt.onCommitFiberRoot(Si,t,void 0,(t.current.flags&128)===128)}catch{}}var xt=Math.clz32?Math.clz32:Dm,Lm=Math.log,Im=Math.LN2;function Dm(t){return t>>>=0,t===0?32:31-(Lm(t)/Im|0)|0}var ya=64,ja=4194304;function Sn(t){switch(t&-t){case 1:return 1;case 2:return 2;case 4:return 4;case 8:return 8;case 16:return 16;case 32:return 32;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return t&4194240;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return t&130023424;case 134217728:return 134217728;case 268435456:return 268435456;case 536870912:return 536870912;case 1073741824:return 1073741824;default:return t}}function Xa(t,s){var n=t.pendingLanes;if(n===0)return 0;var a=0,i=t.suspendedLanes,r=t.pingedLanes,l=n&268435455;if(l!==0){var c=l&~i;c!==0?a=Sn(c):(r&=l,r!==0&&(a=Sn(r)))}else l=n&~i,l!==0?a=Sn(l):r!==0&&(a=Sn(r));if(a===0)return 0;if(s!==0&&s!==a&&!(s&i)&&(i=a&-a,r=s&-s,i>=r||i===16&&(r&4194240)!==0))return s;if(a&4&&(a|=n&16),s=t.entangledLanes,s!==0)for(t=t.entanglements,s&=a;0<s;)n=31-xt(s),i=1<<n,a|=t[n],s&=~i;return a}function Um(t,s){switch(t){case 1:case 2:case 4:return s+250;case 8:case 16:case 32:case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return s+5e3;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return-1;case 134217728:case 268435456:case 536870912:case 1073741824:return-1;default:return-1}}function Bm(t,s){for(var n=t.suspendedLanes,a=t.pingedLanes,i=t.expirationTimes,r=t.pendingLanes;0<r;){var l=31-xt(r),c=1<<l,o=i[l];o===-1?(!(c&n)||c&a)&&(i[l]=Um(c,s)):o<=s&&(t.expiredLanes|=c),r&=~c}}function Br(t){return t=t.pendingLanes&-1073741825,t!==0?t:t&1073741824?1073741824:0}function Md(){var t=ya;return ya<<=1,!(ya&4194240)&&(ya=64),t}function er(t){for(var s=[],n=0;31>n;n++)s.push(t);return s}function ra(t,s,n){t.pendingLanes|=s,s!==536870912&&(t.suspendedLanes=0,t.pingedLanes=0),t=t.eventTimes,s=31-xt(s),t[s]=n}function Hm(t,s){var n=t.pendingLanes&~s;t.pendingLanes=s,t.suspendedLanes=0,t.pingedLanes=0,t.expiredLanes&=s,t.mutableReadLanes&=s,t.entangledLanes&=s,s=t.entanglements;var a=t.eventTimes;for(t=t.expirationTimes;0<n;){var i=31-xt(n),r=1<<i;s[i]=0,a[i]=-1,t[i]=-1,n&=~r}}function zl(t,s){var n=t.entangledLanes|=s;for(t=t.entanglements;n;){var a=31-xt(n),i=1<<a;i&s|t[a]&s&&(t[a]|=s),n&=~i}}var ue=0;function Rd(t){return t&=-t,1<t?4<t?t&268435455?16:536870912:4:1}var Pd,Ol,$d,zd,Od,Hr=!1,va=[],Yt=null,Gt=null,Jt=null,Bn=new Map,Hn=new Map,Vt=[],Wm="mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");function Ho(t,s){switch(t){case"focusin":case"focusout":Yt=null;break;case"dragenter":case"dragleave":Gt=null;break;case"mouseover":case"mouseout":Jt=null;break;case"pointerover":case"pointerout":Bn.delete(s.pointerId);break;case"gotpointercapture":case"lostpointercapture":Hn.delete(s.pointerId)}}function gn(t,s,n,a,i,r){return t===null||t.nativeEvent!==r?(t={blockedOn:s,domEventName:n,eventSystemFlags:a,nativeEvent:r,targetContainers:[i]},s!==null&&(s=oa(s),s!==null&&Ol(s)),t):(t.eventSystemFlags|=a,s=t.targetContainers,i!==null&&s.indexOf(i)===-1&&s.push(i),t)}function Vm(t,s,n,a,i){switch(s){case"focusin":return Yt=gn(Yt,t,s,n,a,i),!0;case"dragenter":return Gt=gn(Gt,t,s,n,a,i),!0;case"mouseover":return Jt=gn(Jt,t,s,n,a,i),!0;case"pointerover":var r=i.pointerId;return Bn.set(r,gn(Bn.get(r)||null,t,s,n,a,i)),!0;case"gotpointercapture":return r=i.pointerId,Hn.set(r,gn(Hn.get(r)||null,t,s,n,a,i)),!0}return!1}function Ld(t){var s=fs(t.target);if(s!==null){var n=Ms(s);if(n!==null){if(s=n.tag,s===13){if(s=_d(n),s!==null){t.blockedOn=s,Od(t.priority,function(){$d(n)});return}}else if(s===3&&n.stateNode.current.memoizedState.isDehydrated){t.blockedOn=n.tag===3?n.stateNode.containerInfo:null;return}}}t.blockedOn=null}function Oa(t){if(t.blockedOn!==null)return!1;for(var s=t.targetContainers;0<s.length;){var n=Wr(t.domEventName,t.eventSystemFlags,s[0],t.nativeEvent);if(n===null){n=t.nativeEvent;var a=new n.constructor(n.type,n);Lr=a,n.target.dispatchEvent(a),Lr=null}else return s=oa(n),s!==null&&Ol(s),t.blockedOn=n,!1;s.shift()}return!0}function Wo(t,s,n){Oa(t)&&n.delete(s)}function qm(){Hr=!1,Yt!==null&&Oa(Yt)&&(Yt=null),Gt!==null&&Oa(Gt)&&(Gt=null),Jt!==null&&Oa(Jt)&&(Jt=null),Bn.forEach(Wo),Hn.forEach(Wo)}function yn(t,s){t.blockedOn===s&&(t.blockedOn=null,Hr||(Hr=!0,Je.unstable_scheduleCallback(Je.unstable_NormalPriority,qm)))}function Wn(t){function s(i){return yn(i,t)}if(0<va.length){yn(va[0],t);for(var n=1;n<va.length;n++){var a=va[n];a.blockedOn===t&&(a.blockedOn=null)}}for(Yt!==null&&yn(Yt,t),Gt!==null&&yn(Gt,t),Jt!==null&&yn(Jt,t),Bn.forEach(s),Hn.forEach(s),n=0;n<Vt.length;n++)a=Vt[n],a.blockedOn===t&&(a.blockedOn=null);for(;0<Vt.length&&(n=Vt[0],n.blockedOn===null);)Ld(n),n.blockedOn===null&&Vt.shift()}var Xs=Dt.ReactCurrentBatchConfig,Za=!0;function Km(t,s,n,a){var i=ue,r=Xs.transition;Xs.transition=null;try{ue=1,Ll(t,s,n,a)}finally{ue=i,Xs.transition=r}}function Qm(t,s,n,a){var i=ue,r=Xs.transition;Xs.transition=null;try{ue=4,Ll(t,s,n,a)}finally{ue=i,Xs.transition=r}}function Ll(t,s,n,a){if(Za){var i=Wr(t,s,n,a);if(i===null)dr(t,s,a,ei,n),Ho(t,a);else if(Vm(i,t,s,n,a))a.stopPropagation();else if(Ho(t,a),s&4&&-1<Wm.indexOf(t)){for(;i!==null;){var r=oa(i);if(r!==null&&Pd(r),r=Wr(t,s,n,a),r===null&&dr(t,s,a,ei,n),r===i)break;i=r}i!==null&&a.stopPropagation()}else dr(t,s,a,null,n)}}var ei=null;function Wr(t,s,n,a){if(ei=null,t=Pl(a),t=fs(t),t!==null)if(s=Ms(t),s===null)t=null;else if(n=s.tag,n===13){if(t=_d(s),t!==null)return t;t=null}else if(n===3){if(s.stateNode.current.memoizedState.isDehydrated)return s.tag===3?s.stateNode.containerInfo:null;t=null}else s!==t&&(t=null);return ei=t,null}function Id(t){switch(t){case"cancel":case"click":case"close":case"contextmenu":case"copy":case"cut":case"auxclick":case"dblclick":case"dragend":case"dragstart":case"drop":case"focusin":case"focusout":case"input":case"invalid":case"keydown":case"keypress":case"keyup":case"mousedown":case"mouseup":case"paste":case"pause":case"play":case"pointercancel":case"pointerdown":case"pointerup":case"ratechange":case"reset":case"resize":case"seeked":case"submit":case"touchcancel":case"touchend":case"touchstart":case"volumechange":case"change":case"selectionchange":case"textInput":case"compositionstart":case"compositionend":case"compositionupdate":case"beforeblur":case"afterblur":case"beforeinput":case"blur":case"fullscreenchange":case"focus":case"hashchange":case"popstate":case"select":case"selectstart":return 1;case"drag":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"mousemove":case"mouseout":case"mouseover":case"pointermove":case"pointerout":case"pointerover":case"scroll":case"toggle":case"touchmove":case"wheel":case"mouseenter":case"mouseleave":case"pointerenter":case"pointerleave":return 4;case"message":switch($m()){case $l:return 1;case Ad:return 4;case Ja:case zm:return 16;case Fd:return 536870912;default:return 16}default:return 16}}var Kt=null,Il=null,La=null;function Dd(){if(La)return La;var t,s=Il,n=s.length,a,i="value"in Kt?Kt.value:Kt.textContent,r=i.length;for(t=0;t<n&&s[t]===i[t];t++);var l=n-t;for(a=1;a<=l&&s[n-a]===i[r-a];a++);return La=i.slice(t,1<a?1-a:void 0)}function Ia(t){var s=t.keyCode;return"charCode"in t?(t=t.charCode,t===0&&s===13&&(t=13)):t=s,t===10&&(t=13),32<=t||t===13?t:0}function wa(){return!0}function Vo(){return!1}function tt(t){function s(n,a,i,r,l){this._reactName=n,this._targetInst=i,this.type=a,this.nativeEvent=r,this.target=l,this.currentTarget=null;for(var c in t)t.hasOwnProperty(c)&&(n=t[c],this[c]=n?n(r):r[c]);return this.isDefaultPrevented=(r.defaultPrevented!=null?r.defaultPrevented:r.returnValue===!1)?wa:Vo,this.isPropagationStopped=Vo,this}return ke(s.prototype,{preventDefault:function(){this.defaultPrevented=!0;var n=this.nativeEvent;n&&(n.preventDefault?n.preventDefault():typeof n.returnValue!="unknown"&&(n.returnValue=!1),this.isDefaultPrevented=wa)},stopPropagation:function(){var n=this.nativeEvent;n&&(n.stopPropagation?n.stopPropagation():typeof n.cancelBubble!="unknown"&&(n.cancelBubble=!0),this.isPropagationStopped=wa)},persist:function(){},isPersistent:wa}),s}var un={eventPhase:0,bubbles:0,cancelable:0,timeStamp:function(t){return t.timeStamp||Date.now()},defaultPrevented:0,isTrusted:0},Dl=tt(un),la=ke({},un,{view:0,detail:0}),Ym=tt(la),tr,sr,jn,Ei=ke({},la,{screenX:0,screenY:0,clientX:0,clientY:0,pageX:0,pageY:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,getModifierState:Ul,button:0,buttons:0,relatedTarget:function(t){return t.relatedTarget===void 0?t.fromElement===t.srcElement?t.toElement:t.fromElement:t.relatedTarget},movementX:function(t){return"movementX"in t?t.movementX:(t!==jn&&(jn&&t.type==="mousemove"?(tr=t.screenX-jn.screenX,sr=t.screenY-jn.screenY):sr=tr=0,jn=t),tr)},movementY:function(t){return"movementY"in t?t.movementY:sr}}),qo=tt(Ei),Gm=ke({},Ei,{dataTransfer:0}),Jm=tt(Gm),Xm=ke({},la,{relatedTarget:0}),nr=tt(Xm),Zm=ke({},un,{animationName:0,elapsedTime:0,pseudoElement:0}),ep=tt(Zm),tp=ke({},un,{clipboardData:function(t){return"clipboardData"in t?t.clipboardData:window.clipboardData}}),sp=tt(tp),np=ke({},un,{data:0}),Ko=tt(np),ap={Esc:"Escape",Spacebar:" ",Left:"ArrowLeft",Up:"ArrowUp",Right:"ArrowRight",Down:"ArrowDown",Del:"Delete",Win:"OS",Menu:"ContextMenu",Apps:"ContextMenu",Scroll:"ScrollLock",MozPrintableKey:"Unidentified"},ip={8:"Backspace",9:"Tab",12:"Clear",13:"Enter",16:"Shift",17:"Control",18:"Alt",19:"Pause",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",45:"Insert",46:"Delete",112:"F1",113:"F2",114:"F3",115:"F4",116:"F5",117:"F6",118:"F7",119:"F8",120:"F9",121:"F10",122:"F11",123:"F12",144:"NumLock",145:"ScrollLock",224:"Meta"},rp={Alt:"altKey",Control:"ctrlKey",Meta:"metaKey",Shift:"shiftKey"};function lp(t){var s=this.nativeEvent;return s.getModifierState?s.getModifierState(t):(t=rp[t])?!!s[t]:!1}function Ul(){return lp}var op=ke({},la,{key:function(t){if(t.key){var s=ap[t.key]||t.key;if(s!=="Unidentified")return s}return t.type==="keypress"?(t=Ia(t),t===13?"Enter":String.fromCharCode(t)):t.type==="keydown"||t.type==="keyup"?ip[t.keyCode]||"Unidentified":""},code:0,location:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,repeat:0,locale:0,getModifierState:Ul,charCode:function(t){return t.type==="keypress"?Ia(t):0},keyCode:function(t){return t.type==="keydown"||t.type==="keyup"?t.keyCode:0},which:function(t){return t.type==="keypress"?Ia(t):t.type==="keydown"||t.type==="keyup"?t.keyCode:0}}),cp=tt(op),dp=ke({},Ei,{pointerId:0,width:0,height:0,pressure:0,tangentialPressure:0,tiltX:0,tiltY:0,twist:0,pointerType:0,isPrimary:0}),Qo=tt(dp),up=ke({},la,{touches:0,targetTouches:0,changedTouches:0,altKey:0,metaKey:0,ctrlKey:0,shiftKey:0,getModifierState:Ul}),hp=tt(up),mp=ke({},un,{propertyName:0,elapsedTime:0,pseudoElement:0}),pp=tt(mp),fp=ke({},Ei,{deltaX:function(t){return"deltaX"in t?t.deltaX:"wheelDeltaX"in t?-t.wheelDeltaX:0},deltaY:function(t){return"deltaY"in t?t.deltaY:"wheelDeltaY"in t?-t.wheelDeltaY:"wheelDelta"in t?-t.wheelDelta:0},deltaZ:0,deltaMode:0}),xp=tt(fp),gp=[9,13,27,32],Bl=Rt&&"CompositionEvent"in window,Fn=null;Rt&&"documentMode"in document&&(Fn=document.documentMode);var yp=Rt&&"TextEvent"in window&&!Fn,Ud=Rt&&(!Bl||Fn&&8<Fn&&11>=Fn),Yo=" ",Go=!1;function Bd(t,s){switch(t){case"keyup":return gp.indexOf(s.keyCode)!==-1;case"keydown":return s.keyCode!==229;case"keypress":case"mousedown":case"focusout":return!0;default:return!1}}function Hd(t){return t=t.detail,typeof t=="object"&&"data"in t?t.data:null}var Is=!1;function jp(t,s){switch(t){case"compositionend":return Hd(s);case"keypress":return s.which!==32?null:(Go=!0,Yo);case"textInput":return t=s.data,t===Yo&&Go?null:t;default:return null}}function vp(t,s){if(Is)return t==="compositionend"||!Bl&&Bd(t,s)?(t=Dd(),La=Il=Kt=null,Is=!1,t):null;switch(t){case"paste":return null;case"keypress":if(!(s.ctrlKey||s.altKey||s.metaKey)||s.ctrlKey&&s.altKey){if(s.char&&1<s.char.length)return s.char;if(s.which)return String.fromCharCode(s.which)}return null;case"compositionend":return Ud&&s.locale!=="ko"?null:s.data;default:return null}}var wp={color:!0,date:!0,datetime:!0,"datetime-local":!0,email:!0,month:!0,number:!0,password:!0,range:!0,search:!0,tel:!0,text:!0,time:!0,url:!0,week:!0};function Jo(t){var s=t&&t.nodeName&&t.nodeName.toLowerCase();return s==="input"?!!wp[t.type]:s==="textarea"}function Wd(t,s,n,a){wd(a),s=ti(s,"onChange"),0<s.length&&(n=new Dl("onChange","change",null,n,a),t.push({event:n,listeners:s}))}var Mn=null,Vn=null;function kp(t){tu(t,0)}function Ti(t){var s=Bs(t);if(pd(s))return t}function bp(t,s){if(t==="change")return s}var Vd=!1;if(Rt){var ar;if(Rt){var ir="oninput"in document;if(!ir){var Xo=document.createElement("div");Xo.setAttribute("oninput","return;"),ir=typeof Xo.oninput=="function"}ar=ir}else ar=!1;Vd=ar&&(!document.documentMode||9<document.documentMode)}function Zo(){Mn&&(Mn.detachEvent("onpropertychange",qd),Vn=Mn=null)}function qd(t){if(t.propertyName==="value"&&Ti(Vn)){var s=[];Wd(s,Vn,t,Pl(t)),Cd(kp,s)}}function Np(t,s,n){t==="focusin"?(Zo(),Mn=s,Vn=n,Mn.attachEvent("onpropertychange",qd)):t==="focusout"&&Zo()}function Cp(t){if(t==="selectionchange"||t==="keyup"||t==="keydown")return Ti(Vn)}function _p(t,s){if(t==="click")return Ti(s)}function Sp(t,s){if(t==="input"||t==="change")return Ti(s)}function Ep(t,s){return t===s&&(t!==0||1/t===1/s)||t!==t&&s!==s}var yt=typeof Object.is=="function"?Object.is:Ep;function qn(t,s){if(yt(t,s))return!0;if(typeof t!="object"||t===null||typeof s!="object"||s===null)return!1;var n=Object.keys(t),a=Object.keys(s);if(n.length!==a.length)return!1;for(a=0;a<n.length;a++){var i=n[a];if(!_r.call(s,i)||!yt(t[i],s[i]))return!1}return!0}function ec(t){for(;t&&t.firstChild;)t=t.firstChild;return t}function tc(t,s){var n=ec(t);t=0;for(var a;n;){if(n.nodeType===3){if(a=t+n.textContent.length,t<=s&&a>=s)return{node:n,offset:s-t};t=a}e:{for(;n;){if(n.nextSibling){n=n.nextSibling;break e}n=n.parentNode}n=void 0}n=ec(n)}}function Kd(t,s){return t&&s?t===s?!0:t&&t.nodeType===3?!1:s&&s.nodeType===3?Kd(t,s.parentNode):"contains"in t?t.contains(s):t.compareDocumentPosition?!!(t.compareDocumentPosition(s)&16):!1:!1}function Qd(){for(var t=window,s=Qa();s instanceof t.HTMLIFrameElement;){try{var n=typeof s.contentWindow.location.href=="string"}catch{n=!1}if(n)t=s.contentWindow;else break;s=Qa(t.document)}return s}function Hl(t){var s=t&&t.nodeName&&t.nodeName.toLowerCase();return s&&(s==="input"&&(t.type==="text"||t.type==="search"||t.type==="tel"||t.type==="url"||t.type==="password")||s==="textarea"||t.contentEditable==="true")}function Tp(t){var s=Qd(),n=t.focusedElem,a=t.selectionRange;if(s!==n&&n&&n.ownerDocument&&Kd(n.ownerDocument.documentElement,n)){if(a!==null&&Hl(n)){if(s=a.start,t=a.end,t===void 0&&(t=s),"selectionStart"in n)n.selectionStart=s,n.selectionEnd=Math.min(t,n.value.length);else if(t=(s=n.ownerDocument||document)&&s.defaultView||window,t.getSelection){t=t.getSelection();var i=n.textContent.length,r=Math.min(a.start,i);a=a.end===void 0?r:Math.min(a.end,i),!t.extend&&r>a&&(i=a,a=r,r=i),i=tc(n,r);var l=tc(n,a);i&&l&&(t.rangeCount!==1||t.anchorNode!==i.node||t.anchorOffset!==i.offset||t.focusNode!==l.node||t.focusOffset!==l.offset)&&(s=s.createRange(),s.setStart(i.node,i.offset),t.removeAllRanges(),r>a?(t.addRange(s),t.extend(l.node,l.offset)):(s.setEnd(l.node,l.offset),t.addRange(s)))}}for(s=[],t=n;t=t.parentNode;)t.nodeType===1&&s.push({element:t,left:t.scrollLeft,top:t.scrollTop});for(typeof n.focus=="function"&&n.focus(),n=0;n<s.length;n++)t=s[n],t.element.scrollLeft=t.left,t.element.scrollTop=t.top}}var Ap=Rt&&"documentMode"in document&&11>=document.documentMode,Ds=null,Vr=null,Rn=null,qr=!1;function sc(t,s,n){var a=n.window===n?n.document:n.nodeType===9?n:n.ownerDocument;qr||Ds==null||Ds!==Qa(a)||(a=Ds,"selectionStart"in a&&Hl(a)?a={start:a.selectionStart,end:a.selectionEnd}:(a=(a.ownerDocument&&a.ownerDocument.defaultView||window).getSelection(),a={anchorNode:a.anchorNode,anchorOffset:a.anchorOffset,focusNode:a.focusNode,focusOffset:a.focusOffset}),Rn&&qn(Rn,a)||(Rn=a,a=ti(Vr,"onSelect"),0<a.length&&(s=new Dl("onSelect","select",null,s,n),t.push({event:s,listeners:a}),s.target=Ds)))}function ka(t,s){var n={};return n[t.toLowerCase()]=s.toLowerCase(),n["Webkit"+t]="webkit"+s,n["Moz"+t]="moz"+s,n}var Us={animationend:ka("Animation","AnimationEnd"),animationiteration:ka("Animation","AnimationIteration"),animationstart:ka("Animation","AnimationStart"),transitionend:ka("Transition","TransitionEnd")},rr={},Yd={};Rt&&(Yd=document.createElement("div").style,"AnimationEvent"in window||(delete Us.animationend.animation,delete Us.animationiteration.animation,delete Us.animationstart.animation),"TransitionEvent"in window||delete Us.transitionend.transition);function Ai(t){if(rr[t])return rr[t];if(!Us[t])return t;var s=Us[t],n;for(n in s)if(s.hasOwnProperty(n)&&n in Yd)return rr[t]=s[n];return t}var Gd=Ai("animationend"),Jd=Ai("animationiteration"),Xd=Ai("animationstart"),Zd=Ai("transitionend"),eu=new Map,nc="abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");function cs(t,s){eu.set(t,s),Fs(s,[t])}for(var lr=0;lr<nc.length;lr++){var or=nc[lr],Fp=or.toLowerCase(),Mp=or[0].toUpperCase()+or.slice(1);cs(Fp,"on"+Mp)}cs(Gd,"onAnimationEnd");cs(Jd,"onAnimationIteration");cs(Xd,"onAnimationStart");cs("dblclick","onDoubleClick");cs("focusin","onFocus");cs("focusout","onBlur");cs(Zd,"onTransitionEnd");tn("onMouseEnter",["mouseout","mouseover"]);tn("onMouseLeave",["mouseout","mouseover"]);tn("onPointerEnter",["pointerout","pointerover"]);tn("onPointerLeave",["pointerout","pointerover"]);Fs("onChange","change click focusin focusout input keydown keyup selectionchange".split(" "));Fs("onSelect","focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));Fs("onBeforeInput",["compositionend","keypress","textInput","paste"]);Fs("onCompositionEnd","compositionend focusout keydown keypress keyup mousedown".split(" "));Fs("onCompositionStart","compositionstart focusout keydown keypress keyup mousedown".split(" "));Fs("onCompositionUpdate","compositionupdate focusout keydown keypress keyup mousedown".split(" "));var En="abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "),Rp=new Set("cancel close invalid load scroll toggle".split(" ").concat(En));function ac(t,s,n){var a=t.type||"unknown-event";t.currentTarget=n,Fm(a,s,void 0,t),t.currentTarget=null}function tu(t,s){s=(s&4)!==0;for(var n=0;n<t.length;n++){var a=t[n],i=a.event;a=a.listeners;e:{var r=void 0;if(s)for(var l=a.length-1;0<=l;l--){var c=a[l],o=c.instance,u=c.currentTarget;if(c=c.listener,o!==r&&i.isPropagationStopped())break e;ac(i,c,u),r=o}else for(l=0;l<a.length;l++){if(c=a[l],o=c.instance,u=c.currentTarget,c=c.listener,o!==r&&i.isPropagationStopped())break e;ac(i,c,u),r=o}}}if(Ga)throw t=Ur,Ga=!1,Ur=null,t}function xe(t,s){var n=s[Jr];n===void 0&&(n=s[Jr]=new Set);var a=t+"__bubble";n.has(a)||(su(s,t,2,!1),n.add(a))}function cr(t,s,n){var a=0;s&&(a|=4),su(n,t,a,s)}var ba="_reactListening"+Math.random().toString(36).slice(2);function Kn(t){if(!t[ba]){t[ba]=!0,cd.forEach(function(n){n!=="selectionchange"&&(Rp.has(n)||cr(n,!1,t),cr(n,!0,t))});var s=t.nodeType===9?t:t.ownerDocument;s===null||s[ba]||(s[ba]=!0,cr("selectionchange",!1,s))}}function su(t,s,n,a){switch(Id(s)){case 1:var i=Km;break;case 4:i=Qm;break;default:i=Ll}n=i.bind(null,s,n,t),i=void 0,!Dr||s!=="touchstart"&&s!=="touchmove"&&s!=="wheel"||(i=!0),a?i!==void 0?t.addEventListener(s,n,{capture:!0,passive:i}):t.addEventListener(s,n,!0):i!==void 0?t.addEventListener(s,n,{passive:i}):t.addEventListener(s,n,!1)}function dr(t,s,n,a,i){var r=a;if(!(s&1)&&!(s&2)&&a!==null)e:for(;;){if(a===null)return;var l=a.tag;if(l===3||l===4){var c=a.stateNode.containerInfo;if(c===i||c.nodeType===8&&c.parentNode===i)break;if(l===4)for(l=a.return;l!==null;){var o=l.tag;if((o===3||o===4)&&(o=l.stateNode.containerInfo,o===i||o.nodeType===8&&o.parentNode===i))return;l=l.return}for(;c!==null;){if(l=fs(c),l===null)return;if(o=l.tag,o===5||o===6){a=r=l;continue e}c=c.parentNode}}a=a.return}Cd(function(){var u=r,p=Pl(n),m=[];e:{var d=eu.get(t);if(d!==void 0){var v=Dl,h=t;switch(t){case"keypress":if(Ia(n)===0)break e;case"keydown":case"keyup":v=cp;break;case"focusin":h="focus",v=nr;break;case"focusout":h="blur",v=nr;break;case"beforeblur":case"afterblur":v=nr;break;case"click":if(n.button===2)break e;case"auxclick":case"dblclick":case"mousedown":case"mousemove":case"mouseup":case"mouseout":case"mouseover":case"contextmenu":v=qo;break;case"drag":case"dragend":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"dragstart":case"drop":v=Jm;break;case"touchcancel":case"touchend":case"touchmove":case"touchstart":v=hp;break;case Gd:case Jd:case Xd:v=ep;break;case Zd:v=pp;break;case"scroll":v=Ym;break;case"wheel":v=xp;break;case"copy":case"cut":case"paste":v=sp;break;case"gotpointercapture":case"lostpointercapture":case"pointercancel":case"pointerdown":case"pointermove":case"pointerout":case"pointerover":case"pointerup":v=Qo}var x=(s&4)!==0,g=!x&&t==="scroll",j=x?d!==null?d+"Capture":null:d;x=[];for(var w=u,k;w!==null;){k=w;var y=k.stateNode;if(k.tag===5&&y!==null&&(k=y,j!==null&&(y=Un(w,j),y!=null&&x.push(Qn(w,y,k)))),g)break;w=w.return}0<x.length&&(d=new v(d,h,null,n,p),m.push({event:d,listeners:x}))}}if(!(s&7)){e:{if(d=t==="mouseover"||t==="pointerover",v=t==="mouseout"||t==="pointerout",d&&n!==Lr&&(h=n.relatedTarget||n.fromElement)&&(fs(h)||h[Pt]))break e;if((v||d)&&(d=p.window===p?p:(d=p.ownerDocument)?d.defaultView||d.parentWindow:window,v?(h=n.relatedTarget||n.toElement,v=u,h=h?fs(h):null,h!==null&&(g=Ms(h),h!==g||h.tag!==5&&h.tag!==6)&&(h=null)):(v=null,h=u),v!==h)){if(x=qo,y="onMouseLeave",j="onMouseEnter",w="mouse",(t==="pointerout"||t==="pointerover")&&(x=Qo,y="onPointerLeave",j="onPointerEnter",w="pointer"),g=v==null?d:Bs(v),k=h==null?d:Bs(h),d=new x(y,w+"leave",v,n,p),d.target=g,d.relatedTarget=k,y=null,fs(p)===u&&(x=new x(j,w+"enter",h,n,p),x.target=k,x.relatedTarget=g,y=x),g=y,v&&h)t:{for(x=v,j=h,w=0,k=x;k;k=Ps(k))w++;for(k=0,y=j;y;y=Ps(y))k++;for(;0<w-k;)x=Ps(x),w--;for(;0<k-w;)j=Ps(j),k--;for(;w--;){if(x===j||j!==null&&x===j.alternate)break t;x=Ps(x),j=Ps(j)}x=null}else x=null;v!==null&&ic(m,d,v,x,!1),h!==null&&g!==null&&ic(m,g,h,x,!0)}}e:{if(d=u?Bs(u):window,v=d.nodeName&&d.nodeName.toLowerCase(),v==="select"||v==="input"&&d.type==="file")var b=bp;else if(Jo(d))if(Vd)b=Sp;else{b=Cp;var _=Np}else(v=d.nodeName)&&v.toLowerCase()==="input"&&(d.type==="checkbox"||d.type==="radio")&&(b=_p);if(b&&(b=b(t,u))){Wd(m,b,n,p);break e}_&&_(t,d,u),t==="focusout"&&(_=d._wrapperState)&&_.controlled&&d.type==="number"&&Rr(d,"number",d.value)}switch(_=u?Bs(u):window,t){case"focusin":(Jo(_)||_.contentEditable==="true")&&(Ds=_,Vr=u,Rn=null);break;case"focusout":Rn=Vr=Ds=null;break;case"mousedown":qr=!0;break;case"contextmenu":case"mouseup":case"dragend":qr=!1,sc(m,n,p);break;case"selectionchange":if(Ap)break;case"keydown":case"keyup":sc(m,n,p)}var T;if(Bl)e:{switch(t){case"compositionstart":var P="onCompositionStart";break e;case"compositionend":P="onCompositionEnd";break e;case"compositionupdate":P="onCompositionUpdate";break e}P=void 0}else Is?Bd(t,n)&&(P="onCompositionEnd"):t==="keydown"&&n.keyCode===229&&(P="onCompositionStart");P&&(Ud&&n.locale!=="ko"&&(Is||P!=="onCompositionStart"?P==="onCompositionEnd"&&Is&&(T=Dd()):(Kt=p,Il="value"in Kt?Kt.value:Kt.textContent,Is=!0)),_=ti(u,P),0<_.length&&(P=new Ko(P,t,null,n,p),m.push({event:P,listeners:_}),T?P.data=T:(T=Hd(n),T!==null&&(P.data=T)))),(T=yp?jp(t,n):vp(t,n))&&(u=ti(u,"onBeforeInput"),0<u.length&&(p=new Ko("onBeforeInput","beforeinput",null,n,p),m.push({event:p,listeners:u}),p.data=T))}tu(m,s)})}function Qn(t,s,n){return{instance:t,listener:s,currentTarget:n}}function ti(t,s){for(var n=s+"Capture",a=[];t!==null;){var i=t,r=i.stateNode;i.tag===5&&r!==null&&(i=r,r=Un(t,n),r!=null&&a.unshift(Qn(t,r,i)),r=Un(t,s),r!=null&&a.push(Qn(t,r,i))),t=t.return}return a}function Ps(t){if(t===null)return null;do t=t.return;while(t&&t.tag!==5);return t||null}function ic(t,s,n,a,i){for(var r=s._reactName,l=[];n!==null&&n!==a;){var c=n,o=c.alternate,u=c.stateNode;if(o!==null&&o===a)break;c.tag===5&&u!==null&&(c=u,i?(o=Un(n,r),o!=null&&l.unshift(Qn(n,o,c))):i||(o=Un(n,r),o!=null&&l.push(Qn(n,o,c)))),n=n.return}l.length!==0&&t.push({event:s,listeners:l})}var Pp=/\r\n?/g,$p=/\u0000|\uFFFD/g;function rc(t){return(typeof t=="string"?t:""+t).replace(Pp,`
`).replace($p,"")}function Na(t,s,n){if(s=rc(s),rc(t)!==s&&n)throw Error(U(425))}function si(){}var Kr=null,Qr=null;function Yr(t,s){return t==="textarea"||t==="noscript"||typeof s.children=="string"||typeof s.children=="number"||typeof s.dangerouslySetInnerHTML=="object"&&s.dangerouslySetInnerHTML!==null&&s.dangerouslySetInnerHTML.__html!=null}var Gr=typeof setTimeout=="function"?setTimeout:void 0,zp=typeof clearTimeout=="function"?clearTimeout:void 0,lc=typeof Promise=="function"?Promise:void 0,Op=typeof queueMicrotask=="function"?queueMicrotask:typeof lc<"u"?function(t){return lc.resolve(null).then(t).catch(Lp)}:Gr;function Lp(t){setTimeout(function(){throw t})}function ur(t,s){var n=s,a=0;do{var i=n.nextSibling;if(t.removeChild(n),i&&i.nodeType===8)if(n=i.data,n==="/$"){if(a===0){t.removeChild(i),Wn(s);return}a--}else n!=="$"&&n!=="$?"&&n!=="$!"||a++;n=i}while(n);Wn(s)}function Xt(t){for(;t!=null;t=t.nextSibling){var s=t.nodeType;if(s===1||s===3)break;if(s===8){if(s=t.data,s==="$"||s==="$!"||s==="$?")break;if(s==="/$")return null}}return t}function oc(t){t=t.previousSibling;for(var s=0;t;){if(t.nodeType===8){var n=t.data;if(n==="$"||n==="$!"||n==="$?"){if(s===0)return t;s--}else n==="/$"&&s++}t=t.previousSibling}return null}var hn=Math.random().toString(36).slice(2),kt="__reactFiber$"+hn,Yn="__reactProps$"+hn,Pt="__reactContainer$"+hn,Jr="__reactEvents$"+hn,Ip="__reactListeners$"+hn,Dp="__reactHandles$"+hn;function fs(t){var s=t[kt];if(s)return s;for(var n=t.parentNode;n;){if(s=n[Pt]||n[kt]){if(n=s.alternate,s.child!==null||n!==null&&n.child!==null)for(t=oc(t);t!==null;){if(n=t[kt])return n;t=oc(t)}return s}t=n,n=t.parentNode}return null}function oa(t){return t=t[kt]||t[Pt],!t||t.tag!==5&&t.tag!==6&&t.tag!==13&&t.tag!==3?null:t}function Bs(t){if(t.tag===5||t.tag===6)return t.stateNode;throw Error(U(33))}function Fi(t){return t[Yn]||null}var Xr=[],Hs=-1;function ds(t){return{current:t}}function ge(t){0>Hs||(t.current=Xr[Hs],Xr[Hs]=null,Hs--)}function fe(t,s){Hs++,Xr[Hs]=t.current,t.current=s}var as={},Oe=ds(as),We=ds(!1),ks=as;function sn(t,s){var n=t.type.contextTypes;if(!n)return as;var a=t.stateNode;if(a&&a.__reactInternalMemoizedUnmaskedChildContext===s)return a.__reactInternalMemoizedMaskedChildContext;var i={},r;for(r in n)i[r]=s[r];return a&&(t=t.stateNode,t.__reactInternalMemoizedUnmaskedChildContext=s,t.__reactInternalMemoizedMaskedChildContext=i),i}function Ve(t){return t=t.childContextTypes,t!=null}function ni(){ge(We),ge(Oe)}function cc(t,s,n){if(Oe.current!==as)throw Error(U(168));fe(Oe,s),fe(We,n)}function nu(t,s,n){var a=t.stateNode;if(s=s.childContextTypes,typeof a.getChildContext!="function")return n;a=a.getChildContext();for(var i in a)if(!(i in s))throw Error(U(108,Nm(t)||"Unknown",i));return ke({},n,a)}function ai(t){return t=(t=t.stateNode)&&t.__reactInternalMemoizedMergedChildContext||as,ks=Oe.current,fe(Oe,t),fe(We,We.current),!0}function dc(t,s,n){var a=t.stateNode;if(!a)throw Error(U(169));n?(t=nu(t,s,ks),a.__reactInternalMemoizedMergedChildContext=t,ge(We),ge(Oe),fe(Oe,t)):ge(We),fe(We,n)}var Et=null,Mi=!1,hr=!1;function au(t){Et===null?Et=[t]:Et.push(t)}function Up(t){Mi=!0,au(t)}function us(){if(!hr&&Et!==null){hr=!0;var t=0,s=ue;try{var n=Et;for(ue=1;t<n.length;t++){var a=n[t];do a=a(!0);while(a!==null)}Et=null,Mi=!1}catch(i){throw Et!==null&&(Et=Et.slice(t+1)),Td($l,us),i}finally{ue=s,hr=!1}}return null}var Ws=[],Vs=0,ii=null,ri=0,nt=[],at=0,bs=null,Tt=1,At="";function ms(t,s){Ws[Vs++]=ri,Ws[Vs++]=ii,ii=t,ri=s}function iu(t,s,n){nt[at++]=Tt,nt[at++]=At,nt[at++]=bs,bs=t;var a=Tt;t=At;var i=32-xt(a)-1;a&=~(1<<i),n+=1;var r=32-xt(s)+i;if(30<r){var l=i-i%5;r=(a&(1<<l)-1).toString(32),a>>=l,i-=l,Tt=1<<32-xt(s)+i|n<<i|a,At=r+t}else Tt=1<<r|n<<i|a,At=t}function Wl(t){t.return!==null&&(ms(t,1),iu(t,1,0))}function Vl(t){for(;t===ii;)ii=Ws[--Vs],Ws[Vs]=null,ri=Ws[--Vs],Ws[Vs]=null;for(;t===bs;)bs=nt[--at],nt[at]=null,At=nt[--at],nt[at]=null,Tt=nt[--at],nt[at]=null}var Ge=null,Ye=null,ye=!1,ft=null;function ru(t,s){var n=it(5,null,null,0);n.elementType="DELETED",n.stateNode=s,n.return=t,s=t.deletions,s===null?(t.deletions=[n],t.flags|=16):s.push(n)}function uc(t,s){switch(t.tag){case 5:var n=t.type;return s=s.nodeType!==1||n.toLowerCase()!==s.nodeName.toLowerCase()?null:s,s!==null?(t.stateNode=s,Ge=t,Ye=Xt(s.firstChild),!0):!1;case 6:return s=t.pendingProps===""||s.nodeType!==3?null:s,s!==null?(t.stateNode=s,Ge=t,Ye=null,!0):!1;case 13:return s=s.nodeType!==8?null:s,s!==null?(n=bs!==null?{id:Tt,overflow:At}:null,t.memoizedState={dehydrated:s,treeContext:n,retryLane:1073741824},n=it(18,null,null,0),n.stateNode=s,n.return=t,t.child=n,Ge=t,Ye=null,!0):!1;default:return!1}}function Zr(t){return(t.mode&1)!==0&&(t.flags&128)===0}function el(t){if(ye){var s=Ye;if(s){var n=s;if(!uc(t,s)){if(Zr(t))throw Error(U(418));s=Xt(n.nextSibling);var a=Ge;s&&uc(t,s)?ru(a,n):(t.flags=t.flags&-4097|2,ye=!1,Ge=t)}}else{if(Zr(t))throw Error(U(418));t.flags=t.flags&-4097|2,ye=!1,Ge=t}}}function hc(t){for(t=t.return;t!==null&&t.tag!==5&&t.tag!==3&&t.tag!==13;)t=t.return;Ge=t}function Ca(t){if(t!==Ge)return!1;if(!ye)return hc(t),ye=!0,!1;var s;if((s=t.tag!==3)&&!(s=t.tag!==5)&&(s=t.type,s=s!=="head"&&s!=="body"&&!Yr(t.type,t.memoizedProps)),s&&(s=Ye)){if(Zr(t))throw lu(),Error(U(418));for(;s;)ru(t,s),s=Xt(s.nextSibling)}if(hc(t),t.tag===13){if(t=t.memoizedState,t=t!==null?t.dehydrated:null,!t)throw Error(U(317));e:{for(t=t.nextSibling,s=0;t;){if(t.nodeType===8){var n=t.data;if(n==="/$"){if(s===0){Ye=Xt(t.nextSibling);break e}s--}else n!=="$"&&n!=="$!"&&n!=="$?"||s++}t=t.nextSibling}Ye=null}}else Ye=Ge?Xt(t.stateNode.nextSibling):null;return!0}function lu(){for(var t=Ye;t;)t=Xt(t.nextSibling)}function nn(){Ye=Ge=null,ye=!1}function ql(t){ft===null?ft=[t]:ft.push(t)}var Bp=Dt.ReactCurrentBatchConfig;function vn(t,s,n){if(t=n.ref,t!==null&&typeof t!="function"&&typeof t!="object"){if(n._owner){if(n=n._owner,n){if(n.tag!==1)throw Error(U(309));var a=n.stateNode}if(!a)throw Error(U(147,t));var i=a,r=""+t;return s!==null&&s.ref!==null&&typeof s.ref=="function"&&s.ref._stringRef===r?s.ref:(s=function(l){var c=i.refs;l===null?delete c[r]:c[r]=l},s._stringRef=r,s)}if(typeof t!="string")throw Error(U(284));if(!n._owner)throw Error(U(290,t))}return t}function _a(t,s){throw t=Object.prototype.toString.call(s),Error(U(31,t==="[object Object]"?"object with keys {"+Object.keys(s).join(", ")+"}":t))}function mc(t){var s=t._init;return s(t._payload)}function ou(t){function s(j,w){if(t){var k=j.deletions;k===null?(j.deletions=[w],j.flags|=16):k.push(w)}}function n(j,w){if(!t)return null;for(;w!==null;)s(j,w),w=w.sibling;return null}function a(j,w){for(j=new Map;w!==null;)w.key!==null?j.set(w.key,w):j.set(w.index,w),w=w.sibling;return j}function i(j,w){return j=ss(j,w),j.index=0,j.sibling=null,j}function r(j,w,k){return j.index=k,t?(k=j.alternate,k!==null?(k=k.index,k<w?(j.flags|=2,w):k):(j.flags|=2,w)):(j.flags|=1048576,w)}function l(j){return t&&j.alternate===null&&(j.flags|=2),j}function c(j,w,k,y){return w===null||w.tag!==6?(w=jr(k,j.mode,y),w.return=j,w):(w=i(w,k),w.return=j,w)}function o(j,w,k,y){var b=k.type;return b===Ls?p(j,w,k.props.children,y,k.key):w!==null&&(w.elementType===b||typeof b=="object"&&b!==null&&b.$$typeof===Ht&&mc(b)===w.type)?(y=i(w,k.props),y.ref=vn(j,w,k),y.return=j,y):(y=qa(k.type,k.key,k.props,null,j.mode,y),y.ref=vn(j,w,k),y.return=j,y)}function u(j,w,k,y){return w===null||w.tag!==4||w.stateNode.containerInfo!==k.containerInfo||w.stateNode.implementation!==k.implementation?(w=vr(k,j.mode,y),w.return=j,w):(w=i(w,k.children||[]),w.return=j,w)}function p(j,w,k,y,b){return w===null||w.tag!==7?(w=vs(k,j.mode,y,b),w.return=j,w):(w=i(w,k),w.return=j,w)}function m(j,w,k){if(typeof w=="string"&&w!==""||typeof w=="number")return w=jr(""+w,j.mode,k),w.return=j,w;if(typeof w=="object"&&w!==null){switch(w.$$typeof){case fa:return k=qa(w.type,w.key,w.props,null,j.mode,k),k.ref=vn(j,null,w),k.return=j,k;case Os:return w=vr(w,j.mode,k),w.return=j,w;case Ht:var y=w._init;return m(j,y(w._payload),k)}if(_n(w)||fn(w))return w=vs(w,j.mode,k,null),w.return=j,w;_a(j,w)}return null}function d(j,w,k,y){var b=w!==null?w.key:null;if(typeof k=="string"&&k!==""||typeof k=="number")return b!==null?null:c(j,w,""+k,y);if(typeof k=="object"&&k!==null){switch(k.$$typeof){case fa:return k.key===b?o(j,w,k,y):null;case Os:return k.key===b?u(j,w,k,y):null;case Ht:return b=k._init,d(j,w,b(k._payload),y)}if(_n(k)||fn(k))return b!==null?null:p(j,w,k,y,null);_a(j,k)}return null}function v(j,w,k,y,b){if(typeof y=="string"&&y!==""||typeof y=="number")return j=j.get(k)||null,c(w,j,""+y,b);if(typeof y=="object"&&y!==null){switch(y.$$typeof){case fa:return j=j.get(y.key===null?k:y.key)||null,o(w,j,y,b);case Os:return j=j.get(y.key===null?k:y.key)||null,u(w,j,y,b);case Ht:var _=y._init;return v(j,w,k,_(y._payload),b)}if(_n(y)||fn(y))return j=j.get(k)||null,p(w,j,y,b,null);_a(w,y)}return null}function h(j,w,k,y){for(var b=null,_=null,T=w,P=w=0,H=null;T!==null&&P<k.length;P++){T.index>P?(H=T,T=null):H=T.sibling;var E=d(j,T,k[P],y);if(E===null){T===null&&(T=H);break}t&&T&&E.alternate===null&&s(j,T),w=r(E,w,P),_===null?b=E:_.sibling=E,_=E,T=H}if(P===k.length)return n(j,T),ye&&ms(j,P),b;if(T===null){for(;P<k.length;P++)T=m(j,k[P],y),T!==null&&(w=r(T,w,P),_===null?b=T:_.sibling=T,_=T);return ye&&ms(j,P),b}for(T=a(j,T);P<k.length;P++)H=v(T,j,P,k[P],y),H!==null&&(t&&H.alternate!==null&&T.delete(H.key===null?P:H.key),w=r(H,w,P),_===null?b=H:_.sibling=H,_=H);return t&&T.forEach(function(R){return s(j,R)}),ye&&ms(j,P),b}function x(j,w,k,y){var b=fn(k);if(typeof b!="function")throw Error(U(150));if(k=b.call(k),k==null)throw Error(U(151));for(var _=b=null,T=w,P=w=0,H=null,E=k.next();T!==null&&!E.done;P++,E=k.next()){T.index>P?(H=T,T=null):H=T.sibling;var R=d(j,T,E.value,y);if(R===null){T===null&&(T=H);break}t&&T&&R.alternate===null&&s(j,T),w=r(R,w,P),_===null?b=R:_.sibling=R,_=R,T=H}if(E.done)return n(j,T),ye&&ms(j,P),b;if(T===null){for(;!E.done;P++,E=k.next())E=m(j,E.value,y),E!==null&&(w=r(E,w,P),_===null?b=E:_.sibling=E,_=E);return ye&&ms(j,P),b}for(T=a(j,T);!E.done;P++,E=k.next())E=v(T,j,P,E.value,y),E!==null&&(t&&E.alternate!==null&&T.delete(E.key===null?P:E.key),w=r(E,w,P),_===null?b=E:_.sibling=E,_=E);return t&&T.forEach(function(L){return s(j,L)}),ye&&ms(j,P),b}function g(j,w,k,y){if(typeof k=="object"&&k!==null&&k.type===Ls&&k.key===null&&(k=k.props.children),typeof k=="object"&&k!==null){switch(k.$$typeof){case fa:e:{for(var b=k.key,_=w;_!==null;){if(_.key===b){if(b=k.type,b===Ls){if(_.tag===7){n(j,_.sibling),w=i(_,k.props.children),w.return=j,j=w;break e}}else if(_.elementType===b||typeof b=="object"&&b!==null&&b.$$typeof===Ht&&mc(b)===_.type){n(j,_.sibling),w=i(_,k.props),w.ref=vn(j,_,k),w.return=j,j=w;break e}n(j,_);break}else s(j,_);_=_.sibling}k.type===Ls?(w=vs(k.props.children,j.mode,y,k.key),w.return=j,j=w):(y=qa(k.type,k.key,k.props,null,j.mode,y),y.ref=vn(j,w,k),y.return=j,j=y)}return l(j);case Os:e:{for(_=k.key;w!==null;){if(w.key===_)if(w.tag===4&&w.stateNode.containerInfo===k.containerInfo&&w.stateNode.implementation===k.implementation){n(j,w.sibling),w=i(w,k.children||[]),w.return=j,j=w;break e}else{n(j,w);break}else s(j,w);w=w.sibling}w=vr(k,j.mode,y),w.return=j,j=w}return l(j);case Ht:return _=k._init,g(j,w,_(k._payload),y)}if(_n(k))return h(j,w,k,y);if(fn(k))return x(j,w,k,y);_a(j,k)}return typeof k=="string"&&k!==""||typeof k=="number"?(k=""+k,w!==null&&w.tag===6?(n(j,w.sibling),w=i(w,k),w.return=j,j=w):(n(j,w),w=jr(k,j.mode,y),w.return=j,j=w),l(j)):n(j,w)}return g}var an=ou(!0),cu=ou(!1),li=ds(null),oi=null,qs=null,Kl=null;function Ql(){Kl=qs=oi=null}function Yl(t){var s=li.current;ge(li),t._currentValue=s}function tl(t,s,n){for(;t!==null;){var a=t.alternate;if((t.childLanes&s)!==s?(t.childLanes|=s,a!==null&&(a.childLanes|=s)):a!==null&&(a.childLanes&s)!==s&&(a.childLanes|=s),t===n)break;t=t.return}}function Zs(t,s){oi=t,Kl=qs=null,t=t.dependencies,t!==null&&t.firstContext!==null&&(t.lanes&s&&(He=!0),t.firstContext=null)}function ct(t){var s=t._currentValue;if(Kl!==t)if(t={context:t,memoizedValue:s,next:null},qs===null){if(oi===null)throw Error(U(308));qs=t,oi.dependencies={lanes:0,firstContext:t}}else qs=qs.next=t;return s}var xs=null;function Gl(t){xs===null?xs=[t]:xs.push(t)}function du(t,s,n,a){var i=s.interleaved;return i===null?(n.next=n,Gl(s)):(n.next=i.next,i.next=n),s.interleaved=n,$t(t,a)}function $t(t,s){t.lanes|=s;var n=t.alternate;for(n!==null&&(n.lanes|=s),n=t,t=t.return;t!==null;)t.childLanes|=s,n=t.alternate,n!==null&&(n.childLanes|=s),n=t,t=t.return;return n.tag===3?n.stateNode:null}var Wt=!1;function Jl(t){t.updateQueue={baseState:t.memoizedState,firstBaseUpdate:null,lastBaseUpdate:null,shared:{pending:null,interleaved:null,lanes:0},effects:null}}function uu(t,s){t=t.updateQueue,s.updateQueue===t&&(s.updateQueue={baseState:t.baseState,firstBaseUpdate:t.firstBaseUpdate,lastBaseUpdate:t.lastBaseUpdate,shared:t.shared,effects:t.effects})}function Mt(t,s){return{eventTime:t,lane:s,tag:0,payload:null,callback:null,next:null}}function Zt(t,s,n){var a=t.updateQueue;if(a===null)return null;if(a=a.shared,re&2){var i=a.pending;return i===null?s.next=s:(s.next=i.next,i.next=s),a.pending=s,$t(t,n)}return i=a.interleaved,i===null?(s.next=s,Gl(a)):(s.next=i.next,i.next=s),a.interleaved=s,$t(t,n)}function Da(t,s,n){if(s=s.updateQueue,s!==null&&(s=s.shared,(n&4194240)!==0)){var a=s.lanes;a&=t.pendingLanes,n|=a,s.lanes=n,zl(t,n)}}function pc(t,s){var n=t.updateQueue,a=t.alternate;if(a!==null&&(a=a.updateQueue,n===a)){var i=null,r=null;if(n=n.firstBaseUpdate,n!==null){do{var l={eventTime:n.eventTime,lane:n.lane,tag:n.tag,payload:n.payload,callback:n.callback,next:null};r===null?i=r=l:r=r.next=l,n=n.next}while(n!==null);r===null?i=r=s:r=r.next=s}else i=r=s;n={baseState:a.baseState,firstBaseUpdate:i,lastBaseUpdate:r,shared:a.shared,effects:a.effects},t.updateQueue=n;return}t=n.lastBaseUpdate,t===null?n.firstBaseUpdate=s:t.next=s,n.lastBaseUpdate=s}function ci(t,s,n,a){var i=t.updateQueue;Wt=!1;var r=i.firstBaseUpdate,l=i.lastBaseUpdate,c=i.shared.pending;if(c!==null){i.shared.pending=null;var o=c,u=o.next;o.next=null,l===null?r=u:l.next=u,l=o;var p=t.alternate;p!==null&&(p=p.updateQueue,c=p.lastBaseUpdate,c!==l&&(c===null?p.firstBaseUpdate=u:c.next=u,p.lastBaseUpdate=o))}if(r!==null){var m=i.baseState;l=0,p=u=o=null,c=r;do{var d=c.lane,v=c.eventTime;if((a&d)===d){p!==null&&(p=p.next={eventTime:v,lane:0,tag:c.tag,payload:c.payload,callback:c.callback,next:null});e:{var h=t,x=c;switch(d=s,v=n,x.tag){case 1:if(h=x.payload,typeof h=="function"){m=h.call(v,m,d);break e}m=h;break e;case 3:h.flags=h.flags&-65537|128;case 0:if(h=x.payload,d=typeof h=="function"?h.call(v,m,d):h,d==null)break e;m=ke({},m,d);break e;case 2:Wt=!0}}c.callback!==null&&c.lane!==0&&(t.flags|=64,d=i.effects,d===null?i.effects=[c]:d.push(c))}else v={eventTime:v,lane:d,tag:c.tag,payload:c.payload,callback:c.callback,next:null},p===null?(u=p=v,o=m):p=p.next=v,l|=d;if(c=c.next,c===null){if(c=i.shared.pending,c===null)break;d=c,c=d.next,d.next=null,i.lastBaseUpdate=d,i.shared.pending=null}}while(!0);if(p===null&&(o=m),i.baseState=o,i.firstBaseUpdate=u,i.lastBaseUpdate=p,s=i.shared.interleaved,s!==null){i=s;do l|=i.lane,i=i.next;while(i!==s)}else r===null&&(i.shared.lanes=0);Cs|=l,t.lanes=l,t.memoizedState=m}}function fc(t,s,n){if(t=s.effects,s.effects=null,t!==null)for(s=0;s<t.length;s++){var a=t[s],i=a.callback;if(i!==null){if(a.callback=null,a=n,typeof i!="function")throw Error(U(191,i));i.call(a)}}}var ca={},Nt=ds(ca),Gn=ds(ca),Jn=ds(ca);function gs(t){if(t===ca)throw Error(U(174));return t}function Xl(t,s){switch(fe(Jn,s),fe(Gn,t),fe(Nt,ca),t=s.nodeType,t){case 9:case 11:s=(s=s.documentElement)?s.namespaceURI:$r(null,"");break;default:t=t===8?s.parentNode:s,s=t.namespaceURI||null,t=t.tagName,s=$r(s,t)}ge(Nt),fe(Nt,s)}function rn(){ge(Nt),ge(Gn),ge(Jn)}function hu(t){gs(Jn.current);var s=gs(Nt.current),n=$r(s,t.type);s!==n&&(fe(Gn,t),fe(Nt,n))}function Zl(t){Gn.current===t&&(ge(Nt),ge(Gn))}var ve=ds(0);function di(t){for(var s=t;s!==null;){if(s.tag===13){var n=s.memoizedState;if(n!==null&&(n=n.dehydrated,n===null||n.data==="$?"||n.data==="$!"))return s}else if(s.tag===19&&s.memoizedProps.revealOrder!==void 0){if(s.flags&128)return s}else if(s.child!==null){s.child.return=s,s=s.child;continue}if(s===t)break;for(;s.sibling===null;){if(s.return===null||s.return===t)return null;s=s.return}s.sibling.return=s.return,s=s.sibling}return null}var mr=[];function eo(){for(var t=0;t<mr.length;t++)mr[t]._workInProgressVersionPrimary=null;mr.length=0}var Ua=Dt.ReactCurrentDispatcher,pr=Dt.ReactCurrentBatchConfig,Ns=0,we=null,Se=null,Te=null,ui=!1,Pn=!1,Xn=0,Hp=0;function Pe(){throw Error(U(321))}function to(t,s){if(s===null)return!1;for(var n=0;n<s.length&&n<t.length;n++)if(!yt(t[n],s[n]))return!1;return!0}function so(t,s,n,a,i,r){if(Ns=r,we=s,s.memoizedState=null,s.updateQueue=null,s.lanes=0,Ua.current=t===null||t.memoizedState===null?Kp:Qp,t=n(a,i),Pn){r=0;do{if(Pn=!1,Xn=0,25<=r)throw Error(U(301));r+=1,Te=Se=null,s.updateQueue=null,Ua.current=Yp,t=n(a,i)}while(Pn)}if(Ua.current=hi,s=Se!==null&&Se.next!==null,Ns=0,Te=Se=we=null,ui=!1,s)throw Error(U(300));return t}function no(){var t=Xn!==0;return Xn=0,t}function wt(){var t={memoizedState:null,baseState:null,baseQueue:null,queue:null,next:null};return Te===null?we.memoizedState=Te=t:Te=Te.next=t,Te}function dt(){if(Se===null){var t=we.alternate;t=t!==null?t.memoizedState:null}else t=Se.next;var s=Te===null?we.memoizedState:Te.next;if(s!==null)Te=s,Se=t;else{if(t===null)throw Error(U(310));Se=t,t={memoizedState:Se.memoizedState,baseState:Se.baseState,baseQueue:Se.baseQueue,queue:Se.queue,next:null},Te===null?we.memoizedState=Te=t:Te=Te.next=t}return Te}function Zn(t,s){return typeof s=="function"?s(t):s}function fr(t){var s=dt(),n=s.queue;if(n===null)throw Error(U(311));n.lastRenderedReducer=t;var a=Se,i=a.baseQueue,r=n.pending;if(r!==null){if(i!==null){var l=i.next;i.next=r.next,r.next=l}a.baseQueue=i=r,n.pending=null}if(i!==null){r=i.next,a=a.baseState;var c=l=null,o=null,u=r;do{var p=u.lane;if((Ns&p)===p)o!==null&&(o=o.next={lane:0,action:u.action,hasEagerState:u.hasEagerState,eagerState:u.eagerState,next:null}),a=u.hasEagerState?u.eagerState:t(a,u.action);else{var m={lane:p,action:u.action,hasEagerState:u.hasEagerState,eagerState:u.eagerState,next:null};o===null?(c=o=m,l=a):o=o.next=m,we.lanes|=p,Cs|=p}u=u.next}while(u!==null&&u!==r);o===null?l=a:o.next=c,yt(a,s.memoizedState)||(He=!0),s.memoizedState=a,s.baseState=l,s.baseQueue=o,n.lastRenderedState=a}if(t=n.interleaved,t!==null){i=t;do r=i.lane,we.lanes|=r,Cs|=r,i=i.next;while(i!==t)}else i===null&&(n.lanes=0);return[s.memoizedState,n.dispatch]}function xr(t){var s=dt(),n=s.queue;if(n===null)throw Error(U(311));n.lastRenderedReducer=t;var a=n.dispatch,i=n.pending,r=s.memoizedState;if(i!==null){n.pending=null;var l=i=i.next;do r=t(r,l.action),l=l.next;while(l!==i);yt(r,s.memoizedState)||(He=!0),s.memoizedState=r,s.baseQueue===null&&(s.baseState=r),n.lastRenderedState=r}return[r,a]}function mu(){}function pu(t,s){var n=we,a=dt(),i=s(),r=!yt(a.memoizedState,i);if(r&&(a.memoizedState=i,He=!0),a=a.queue,ao(gu.bind(null,n,a,t),[t]),a.getSnapshot!==s||r||Te!==null&&Te.memoizedState.tag&1){if(n.flags|=2048,ea(9,xu.bind(null,n,a,i,s),void 0,null),Ae===null)throw Error(U(349));Ns&30||fu(n,s,i)}return i}function fu(t,s,n){t.flags|=16384,t={getSnapshot:s,value:n},s=we.updateQueue,s===null?(s={lastEffect:null,stores:null},we.updateQueue=s,s.stores=[t]):(n=s.stores,n===null?s.stores=[t]:n.push(t))}function xu(t,s,n,a){s.value=n,s.getSnapshot=a,yu(s)&&ju(t)}function gu(t,s,n){return n(function(){yu(s)&&ju(t)})}function yu(t){var s=t.getSnapshot;t=t.value;try{var n=s();return!yt(t,n)}catch{return!0}}function ju(t){var s=$t(t,1);s!==null&&gt(s,t,1,-1)}function xc(t){var s=wt();return typeof t=="function"&&(t=t()),s.memoizedState=s.baseState=t,t={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:Zn,lastRenderedState:t},s.queue=t,t=t.dispatch=qp.bind(null,we,t),[s.memoizedState,t]}function ea(t,s,n,a){return t={tag:t,create:s,destroy:n,deps:a,next:null},s=we.updateQueue,s===null?(s={lastEffect:null,stores:null},we.updateQueue=s,s.lastEffect=t.next=t):(n=s.lastEffect,n===null?s.lastEffect=t.next=t:(a=n.next,n.next=t,t.next=a,s.lastEffect=t)),t}function vu(){return dt().memoizedState}function Ba(t,s,n,a){var i=wt();we.flags|=t,i.memoizedState=ea(1|s,n,void 0,a===void 0?null:a)}function Ri(t,s,n,a){var i=dt();a=a===void 0?null:a;var r=void 0;if(Se!==null){var l=Se.memoizedState;if(r=l.destroy,a!==null&&to(a,l.deps)){i.memoizedState=ea(s,n,r,a);return}}we.flags|=t,i.memoizedState=ea(1|s,n,r,a)}function gc(t,s){return Ba(8390656,8,t,s)}function ao(t,s){return Ri(2048,8,t,s)}function wu(t,s){return Ri(4,2,t,s)}function ku(t,s){return Ri(4,4,t,s)}function bu(t,s){if(typeof s=="function")return t=t(),s(t),function(){s(null)};if(s!=null)return t=t(),s.current=t,function(){s.current=null}}function Nu(t,s,n){return n=n!=null?n.concat([t]):null,Ri(4,4,bu.bind(null,s,t),n)}function io(){}function Cu(t,s){var n=dt();s=s===void 0?null:s;var a=n.memoizedState;return a!==null&&s!==null&&to(s,a[1])?a[0]:(n.memoizedState=[t,s],t)}function _u(t,s){var n=dt();s=s===void 0?null:s;var a=n.memoizedState;return a!==null&&s!==null&&to(s,a[1])?a[0]:(t=t(),n.memoizedState=[t,s],t)}function Su(t,s,n){return Ns&21?(yt(n,s)||(n=Md(),we.lanes|=n,Cs|=n,t.baseState=!0),s):(t.baseState&&(t.baseState=!1,He=!0),t.memoizedState=n)}function Wp(t,s){var n=ue;ue=n!==0&&4>n?n:4,t(!0);var a=pr.transition;pr.transition={};try{t(!1),s()}finally{ue=n,pr.transition=a}}function Eu(){return dt().memoizedState}function Vp(t,s,n){var a=ts(t);if(n={lane:a,action:n,hasEagerState:!1,eagerState:null,next:null},Tu(t))Au(s,n);else if(n=du(t,s,n,a),n!==null){var i=Ie();gt(n,t,a,i),Fu(n,s,a)}}function qp(t,s,n){var a=ts(t),i={lane:a,action:n,hasEagerState:!1,eagerState:null,next:null};if(Tu(t))Au(s,i);else{var r=t.alternate;if(t.lanes===0&&(r===null||r.lanes===0)&&(r=s.lastRenderedReducer,r!==null))try{var l=s.lastRenderedState,c=r(l,n);if(i.hasEagerState=!0,i.eagerState=c,yt(c,l)){var o=s.interleaved;o===null?(i.next=i,Gl(s)):(i.next=o.next,o.next=i),s.interleaved=i;return}}catch{}finally{}n=du(t,s,i,a),n!==null&&(i=Ie(),gt(n,t,a,i),Fu(n,s,a))}}function Tu(t){var s=t.alternate;return t===we||s!==null&&s===we}function Au(t,s){Pn=ui=!0;var n=t.pending;n===null?s.next=s:(s.next=n.next,n.next=s),t.pending=s}function Fu(t,s,n){if(n&4194240){var a=s.lanes;a&=t.pendingLanes,n|=a,s.lanes=n,zl(t,n)}}var hi={readContext:ct,useCallback:Pe,useContext:Pe,useEffect:Pe,useImperativeHandle:Pe,useInsertionEffect:Pe,useLayoutEffect:Pe,useMemo:Pe,useReducer:Pe,useRef:Pe,useState:Pe,useDebugValue:Pe,useDeferredValue:Pe,useTransition:Pe,useMutableSource:Pe,useSyncExternalStore:Pe,useId:Pe,unstable_isNewReconciler:!1},Kp={readContext:ct,useCallback:function(t,s){return wt().memoizedState=[t,s===void 0?null:s],t},useContext:ct,useEffect:gc,useImperativeHandle:function(t,s,n){return n=n!=null?n.concat([t]):null,Ba(4194308,4,bu.bind(null,s,t),n)},useLayoutEffect:function(t,s){return Ba(4194308,4,t,s)},useInsertionEffect:function(t,s){return Ba(4,2,t,s)},useMemo:function(t,s){var n=wt();return s=s===void 0?null:s,t=t(),n.memoizedState=[t,s],t},useReducer:function(t,s,n){var a=wt();return s=n!==void 0?n(s):s,a.memoizedState=a.baseState=s,t={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:t,lastRenderedState:s},a.queue=t,t=t.dispatch=Vp.bind(null,we,t),[a.memoizedState,t]},useRef:function(t){var s=wt();return t={current:t},s.memoizedState=t},useState:xc,useDebugValue:io,useDeferredValue:function(t){return wt().memoizedState=t},useTransition:function(){var t=xc(!1),s=t[0];return t=Wp.bind(null,t[1]),wt().memoizedState=t,[s,t]},useMutableSource:function(){},useSyncExternalStore:function(t,s,n){var a=we,i=wt();if(ye){if(n===void 0)throw Error(U(407));n=n()}else{if(n=s(),Ae===null)throw Error(U(349));Ns&30||fu(a,s,n)}i.memoizedState=n;var r={value:n,getSnapshot:s};return i.queue=r,gc(gu.bind(null,a,r,t),[t]),a.flags|=2048,ea(9,xu.bind(null,a,r,n,s),void 0,null),n},useId:function(){var t=wt(),s=Ae.identifierPrefix;if(ye){var n=At,a=Tt;n=(a&~(1<<32-xt(a)-1)).toString(32)+n,s=":"+s+"R"+n,n=Xn++,0<n&&(s+="H"+n.toString(32)),s+=":"}else n=Hp++,s=":"+s+"r"+n.toString(32)+":";return t.memoizedState=s},unstable_isNewReconciler:!1},Qp={readContext:ct,useCallback:Cu,useContext:ct,useEffect:ao,useImperativeHandle:Nu,useInsertionEffect:wu,useLayoutEffect:ku,useMemo:_u,useReducer:fr,useRef:vu,useState:function(){return fr(Zn)},useDebugValue:io,useDeferredValue:function(t){var s=dt();return Su(s,Se.memoizedState,t)},useTransition:function(){var t=fr(Zn)[0],s=dt().memoizedState;return[t,s]},useMutableSource:mu,useSyncExternalStore:pu,useId:Eu,unstable_isNewReconciler:!1},Yp={readContext:ct,useCallback:Cu,useContext:ct,useEffect:ao,useImperativeHandle:Nu,useInsertionEffect:wu,useLayoutEffect:ku,useMemo:_u,useReducer:xr,useRef:vu,useState:function(){return xr(Zn)},useDebugValue:io,useDeferredValue:function(t){var s=dt();return Se===null?s.memoizedState=t:Su(s,Se.memoizedState,t)},useTransition:function(){var t=xr(Zn)[0],s=dt().memoizedState;return[t,s]},useMutableSource:mu,useSyncExternalStore:pu,useId:Eu,unstable_isNewReconciler:!1};function mt(t,s){if(t&&t.defaultProps){s=ke({},s),t=t.defaultProps;for(var n in t)s[n]===void 0&&(s[n]=t[n]);return s}return s}function sl(t,s,n,a){s=t.memoizedState,n=n(a,s),n=n==null?s:ke({},s,n),t.memoizedState=n,t.lanes===0&&(t.updateQueue.baseState=n)}var Pi={isMounted:function(t){return(t=t._reactInternals)?Ms(t)===t:!1},enqueueSetState:function(t,s,n){t=t._reactInternals;var a=Ie(),i=ts(t),r=Mt(a,i);r.payload=s,n!=null&&(r.callback=n),s=Zt(t,r,i),s!==null&&(gt(s,t,i,a),Da(s,t,i))},enqueueReplaceState:function(t,s,n){t=t._reactInternals;var a=Ie(),i=ts(t),r=Mt(a,i);r.tag=1,r.payload=s,n!=null&&(r.callback=n),s=Zt(t,r,i),s!==null&&(gt(s,t,i,a),Da(s,t,i))},enqueueForceUpdate:function(t,s){t=t._reactInternals;var n=Ie(),a=ts(t),i=Mt(n,a);i.tag=2,s!=null&&(i.callback=s),s=Zt(t,i,a),s!==null&&(gt(s,t,a,n),Da(s,t,a))}};function yc(t,s,n,a,i,r,l){return t=t.stateNode,typeof t.shouldComponentUpdate=="function"?t.shouldComponentUpdate(a,r,l):s.prototype&&s.prototype.isPureReactComponent?!qn(n,a)||!qn(i,r):!0}function Mu(t,s,n){var a=!1,i=as,r=s.contextType;return typeof r=="object"&&r!==null?r=ct(r):(i=Ve(s)?ks:Oe.current,a=s.contextTypes,r=(a=a!=null)?sn(t,i):as),s=new s(n,r),t.memoizedState=s.state!==null&&s.state!==void 0?s.state:null,s.updater=Pi,t.stateNode=s,s._reactInternals=t,a&&(t=t.stateNode,t.__reactInternalMemoizedUnmaskedChildContext=i,t.__reactInternalMemoizedMaskedChildContext=r),s}function jc(t,s,n,a){t=s.state,typeof s.componentWillReceiveProps=="function"&&s.componentWillReceiveProps(n,a),typeof s.UNSAFE_componentWillReceiveProps=="function"&&s.UNSAFE_componentWillReceiveProps(n,a),s.state!==t&&Pi.enqueueReplaceState(s,s.state,null)}function nl(t,s,n,a){var i=t.stateNode;i.props=n,i.state=t.memoizedState,i.refs={},Jl(t);var r=s.contextType;typeof r=="object"&&r!==null?i.context=ct(r):(r=Ve(s)?ks:Oe.current,i.context=sn(t,r)),i.state=t.memoizedState,r=s.getDerivedStateFromProps,typeof r=="function"&&(sl(t,s,r,n),i.state=t.memoizedState),typeof s.getDerivedStateFromProps=="function"||typeof i.getSnapshotBeforeUpdate=="function"||typeof i.UNSAFE_componentWillMount!="function"&&typeof i.componentWillMount!="function"||(s=i.state,typeof i.componentWillMount=="function"&&i.componentWillMount(),typeof i.UNSAFE_componentWillMount=="function"&&i.UNSAFE_componentWillMount(),s!==i.state&&Pi.enqueueReplaceState(i,i.state,null),ci(t,n,i,a),i.state=t.memoizedState),typeof i.componentDidMount=="function"&&(t.flags|=4194308)}function ln(t,s){try{var n="",a=s;do n+=bm(a),a=a.return;while(a);var i=n}catch(r){i=`
Error generating stack: `+r.message+`
`+r.stack}return{value:t,source:s,stack:i,digest:null}}function gr(t,s,n){return{value:t,source:null,stack:n??null,digest:s??null}}function al(t,s){try{console.error(s.value)}catch(n){setTimeout(function(){throw n})}}var Gp=typeof WeakMap=="function"?WeakMap:Map;function Ru(t,s,n){n=Mt(-1,n),n.tag=3,n.payload={element:null};var a=s.value;return n.callback=function(){pi||(pi=!0,pl=a),al(t,s)},n}function Pu(t,s,n){n=Mt(-1,n),n.tag=3;var a=t.type.getDerivedStateFromError;if(typeof a=="function"){var i=s.value;n.payload=function(){return a(i)},n.callback=function(){al(t,s)}}var r=t.stateNode;return r!==null&&typeof r.componentDidCatch=="function"&&(n.callback=function(){al(t,s),typeof a!="function"&&(es===null?es=new Set([this]):es.add(this));var l=s.stack;this.componentDidCatch(s.value,{componentStack:l!==null?l:""})}),n}function vc(t,s,n){var a=t.pingCache;if(a===null){a=t.pingCache=new Gp;var i=new Set;a.set(s,i)}else i=a.get(s),i===void 0&&(i=new Set,a.set(s,i));i.has(n)||(i.add(n),t=uf.bind(null,t,s,n),s.then(t,t))}function wc(t){do{var s;if((s=t.tag===13)&&(s=t.memoizedState,s=s!==null?s.dehydrated!==null:!0),s)return t;t=t.return}while(t!==null);return null}function kc(t,s,n,a,i){return t.mode&1?(t.flags|=65536,t.lanes=i,t):(t===s?t.flags|=65536:(t.flags|=128,n.flags|=131072,n.flags&=-52805,n.tag===1&&(n.alternate===null?n.tag=17:(s=Mt(-1,1),s.tag=2,Zt(n,s,1))),n.lanes|=1),t)}var Jp=Dt.ReactCurrentOwner,He=!1;function Le(t,s,n,a){s.child=t===null?cu(s,null,n,a):an(s,t.child,n,a)}function bc(t,s,n,a,i){n=n.render;var r=s.ref;return Zs(s,i),a=so(t,s,n,a,r,i),n=no(),t!==null&&!He?(s.updateQueue=t.updateQueue,s.flags&=-2053,t.lanes&=~i,zt(t,s,i)):(ye&&n&&Wl(s),s.flags|=1,Le(t,s,a,i),s.child)}function Nc(t,s,n,a,i){if(t===null){var r=n.type;return typeof r=="function"&&!po(r)&&r.defaultProps===void 0&&n.compare===null&&n.defaultProps===void 0?(s.tag=15,s.type=r,$u(t,s,r,a,i)):(t=qa(n.type,null,a,s,s.mode,i),t.ref=s.ref,t.return=s,s.child=t)}if(r=t.child,!(t.lanes&i)){var l=r.memoizedProps;if(n=n.compare,n=n!==null?n:qn,n(l,a)&&t.ref===s.ref)return zt(t,s,i)}return s.flags|=1,t=ss(r,a),t.ref=s.ref,t.return=s,s.child=t}function $u(t,s,n,a,i){if(t!==null){var r=t.memoizedProps;if(qn(r,a)&&t.ref===s.ref)if(He=!1,s.pendingProps=a=r,(t.lanes&i)!==0)t.flags&131072&&(He=!0);else return s.lanes=t.lanes,zt(t,s,i)}return il(t,s,n,a,i)}function zu(t,s,n){var a=s.pendingProps,i=a.children,r=t!==null?t.memoizedState:null;if(a.mode==="hidden")if(!(s.mode&1))s.memoizedState={baseLanes:0,cachePool:null,transitions:null},fe(Qs,Qe),Qe|=n;else{if(!(n&1073741824))return t=r!==null?r.baseLanes|n:n,s.lanes=s.childLanes=1073741824,s.memoizedState={baseLanes:t,cachePool:null,transitions:null},s.updateQueue=null,fe(Qs,Qe),Qe|=t,null;s.memoizedState={baseLanes:0,cachePool:null,transitions:null},a=r!==null?r.baseLanes:n,fe(Qs,Qe),Qe|=a}else r!==null?(a=r.baseLanes|n,s.memoizedState=null):a=n,fe(Qs,Qe),Qe|=a;return Le(t,s,i,n),s.child}function Ou(t,s){var n=s.ref;(t===null&&n!==null||t!==null&&t.ref!==n)&&(s.flags|=512,s.flags|=2097152)}function il(t,s,n,a,i){var r=Ve(n)?ks:Oe.current;return r=sn(s,r),Zs(s,i),n=so(t,s,n,a,r,i),a=no(),t!==null&&!He?(s.updateQueue=t.updateQueue,s.flags&=-2053,t.lanes&=~i,zt(t,s,i)):(ye&&a&&Wl(s),s.flags|=1,Le(t,s,n,i),s.child)}function Cc(t,s,n,a,i){if(Ve(n)){var r=!0;ai(s)}else r=!1;if(Zs(s,i),s.stateNode===null)Ha(t,s),Mu(s,n,a),nl(s,n,a,i),a=!0;else if(t===null){var l=s.stateNode,c=s.memoizedProps;l.props=c;var o=l.context,u=n.contextType;typeof u=="object"&&u!==null?u=ct(u):(u=Ve(n)?ks:Oe.current,u=sn(s,u));var p=n.getDerivedStateFromProps,m=typeof p=="function"||typeof l.getSnapshotBeforeUpdate=="function";m||typeof l.UNSAFE_componentWillReceiveProps!="function"&&typeof l.componentWillReceiveProps!="function"||(c!==a||o!==u)&&jc(s,l,a,u),Wt=!1;var d=s.memoizedState;l.state=d,ci(s,a,l,i),o=s.memoizedState,c!==a||d!==o||We.current||Wt?(typeof p=="function"&&(sl(s,n,p,a),o=s.memoizedState),(c=Wt||yc(s,n,c,a,d,o,u))?(m||typeof l.UNSAFE_componentWillMount!="function"&&typeof l.componentWillMount!="function"||(typeof l.componentWillMount=="function"&&l.componentWillMount(),typeof l.UNSAFE_componentWillMount=="function"&&l.UNSAFE_componentWillMount()),typeof l.componentDidMount=="function"&&(s.flags|=4194308)):(typeof l.componentDidMount=="function"&&(s.flags|=4194308),s.memoizedProps=a,s.memoizedState=o),l.props=a,l.state=o,l.context=u,a=c):(typeof l.componentDidMount=="function"&&(s.flags|=4194308),a=!1)}else{l=s.stateNode,uu(t,s),c=s.memoizedProps,u=s.type===s.elementType?c:mt(s.type,c),l.props=u,m=s.pendingProps,d=l.context,o=n.contextType,typeof o=="object"&&o!==null?o=ct(o):(o=Ve(n)?ks:Oe.current,o=sn(s,o));var v=n.getDerivedStateFromProps;(p=typeof v=="function"||typeof l.getSnapshotBeforeUpdate=="function")||typeof l.UNSAFE_componentWillReceiveProps!="function"&&typeof l.componentWillReceiveProps!="function"||(c!==m||d!==o)&&jc(s,l,a,o),Wt=!1,d=s.memoizedState,l.state=d,ci(s,a,l,i);var h=s.memoizedState;c!==m||d!==h||We.current||Wt?(typeof v=="function"&&(sl(s,n,v,a),h=s.memoizedState),(u=Wt||yc(s,n,u,a,d,h,o)||!1)?(p||typeof l.UNSAFE_componentWillUpdate!="function"&&typeof l.componentWillUpdate!="function"||(typeof l.componentWillUpdate=="function"&&l.componentWillUpdate(a,h,o),typeof l.UNSAFE_componentWillUpdate=="function"&&l.UNSAFE_componentWillUpdate(a,h,o)),typeof l.componentDidUpdate=="function"&&(s.flags|=4),typeof l.getSnapshotBeforeUpdate=="function"&&(s.flags|=1024)):(typeof l.componentDidUpdate!="function"||c===t.memoizedProps&&d===t.memoizedState||(s.flags|=4),typeof l.getSnapshotBeforeUpdate!="function"||c===t.memoizedProps&&d===t.memoizedState||(s.flags|=1024),s.memoizedProps=a,s.memoizedState=h),l.props=a,l.state=h,l.context=o,a=u):(typeof l.componentDidUpdate!="function"||c===t.memoizedProps&&d===t.memoizedState||(s.flags|=4),typeof l.getSnapshotBeforeUpdate!="function"||c===t.memoizedProps&&d===t.memoizedState||(s.flags|=1024),a=!1)}return rl(t,s,n,a,r,i)}function rl(t,s,n,a,i,r){Ou(t,s);var l=(s.flags&128)!==0;if(!a&&!l)return i&&dc(s,n,!1),zt(t,s,r);a=s.stateNode,Jp.current=s;var c=l&&typeof n.getDerivedStateFromError!="function"?null:a.render();return s.flags|=1,t!==null&&l?(s.child=an(s,t.child,null,r),s.child=an(s,null,c,r)):Le(t,s,c,r),s.memoizedState=a.state,i&&dc(s,n,!0),s.child}function Lu(t){var s=t.stateNode;s.pendingContext?cc(t,s.pendingContext,s.pendingContext!==s.context):s.context&&cc(t,s.context,!1),Xl(t,s.containerInfo)}function _c(t,s,n,a,i){return nn(),ql(i),s.flags|=256,Le(t,s,n,a),s.child}var ll={dehydrated:null,treeContext:null,retryLane:0};function ol(t){return{baseLanes:t,cachePool:null,transitions:null}}function Iu(t,s,n){var a=s.pendingProps,i=ve.current,r=!1,l=(s.flags&128)!==0,c;if((c=l)||(c=t!==null&&t.memoizedState===null?!1:(i&2)!==0),c?(r=!0,s.flags&=-129):(t===null||t.memoizedState!==null)&&(i|=1),fe(ve,i&1),t===null)return el(s),t=s.memoizedState,t!==null&&(t=t.dehydrated,t!==null)?(s.mode&1?t.data==="$!"?s.lanes=8:s.lanes=1073741824:s.lanes=1,null):(l=a.children,t=a.fallback,r?(a=s.mode,r=s.child,l={mode:"hidden",children:l},!(a&1)&&r!==null?(r.childLanes=0,r.pendingProps=l):r=Oi(l,a,0,null),t=vs(t,a,n,null),r.return=s,t.return=s,r.sibling=t,s.child=r,s.child.memoizedState=ol(n),s.memoizedState=ll,t):ro(s,l));if(i=t.memoizedState,i!==null&&(c=i.dehydrated,c!==null))return Xp(t,s,l,a,c,i,n);if(r){r=a.fallback,l=s.mode,i=t.child,c=i.sibling;var o={mode:"hidden",children:a.children};return!(l&1)&&s.child!==i?(a=s.child,a.childLanes=0,a.pendingProps=o,s.deletions=null):(a=ss(i,o),a.subtreeFlags=i.subtreeFlags&14680064),c!==null?r=ss(c,r):(r=vs(r,l,n,null),r.flags|=2),r.return=s,a.return=s,a.sibling=r,s.child=a,a=r,r=s.child,l=t.child.memoizedState,l=l===null?ol(n):{baseLanes:l.baseLanes|n,cachePool:null,transitions:l.transitions},r.memoizedState=l,r.childLanes=t.childLanes&~n,s.memoizedState=ll,a}return r=t.child,t=r.sibling,a=ss(r,{mode:"visible",children:a.children}),!(s.mode&1)&&(a.lanes=n),a.return=s,a.sibling=null,t!==null&&(n=s.deletions,n===null?(s.deletions=[t],s.flags|=16):n.push(t)),s.child=a,s.memoizedState=null,a}function ro(t,s){return s=Oi({mode:"visible",children:s},t.mode,0,null),s.return=t,t.child=s}function Sa(t,s,n,a){return a!==null&&ql(a),an(s,t.child,null,n),t=ro(s,s.pendingProps.children),t.flags|=2,s.memoizedState=null,t}function Xp(t,s,n,a,i,r,l){if(n)return s.flags&256?(s.flags&=-257,a=gr(Error(U(422))),Sa(t,s,l,a)):s.memoizedState!==null?(s.child=t.child,s.flags|=128,null):(r=a.fallback,i=s.mode,a=Oi({mode:"visible",children:a.children},i,0,null),r=vs(r,i,l,null),r.flags|=2,a.return=s,r.return=s,a.sibling=r,s.child=a,s.mode&1&&an(s,t.child,null,l),s.child.memoizedState=ol(l),s.memoizedState=ll,r);if(!(s.mode&1))return Sa(t,s,l,null);if(i.data==="$!"){if(a=i.nextSibling&&i.nextSibling.dataset,a)var c=a.dgst;return a=c,r=Error(U(419)),a=gr(r,a,void 0),Sa(t,s,l,a)}if(c=(l&t.childLanes)!==0,He||c){if(a=Ae,a!==null){switch(l&-l){case 4:i=2;break;case 16:i=8;break;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:i=32;break;case 536870912:i=268435456;break;default:i=0}i=i&(a.suspendedLanes|l)?0:i,i!==0&&i!==r.retryLane&&(r.retryLane=i,$t(t,i),gt(a,t,i,-1))}return mo(),a=gr(Error(U(421))),Sa(t,s,l,a)}return i.data==="$?"?(s.flags|=128,s.child=t.child,s=hf.bind(null,t),i._reactRetry=s,null):(t=r.treeContext,Ye=Xt(i.nextSibling),Ge=s,ye=!0,ft=null,t!==null&&(nt[at++]=Tt,nt[at++]=At,nt[at++]=bs,Tt=t.id,At=t.overflow,bs=s),s=ro(s,a.children),s.flags|=4096,s)}function Sc(t,s,n){t.lanes|=s;var a=t.alternate;a!==null&&(a.lanes|=s),tl(t.return,s,n)}function yr(t,s,n,a,i){var r=t.memoizedState;r===null?t.memoizedState={isBackwards:s,rendering:null,renderingStartTime:0,last:a,tail:n,tailMode:i}:(r.isBackwards=s,r.rendering=null,r.renderingStartTime=0,r.last=a,r.tail=n,r.tailMode=i)}function Du(t,s,n){var a=s.pendingProps,i=a.revealOrder,r=a.tail;if(Le(t,s,a.children,n),a=ve.current,a&2)a=a&1|2,s.flags|=128;else{if(t!==null&&t.flags&128)e:for(t=s.child;t!==null;){if(t.tag===13)t.memoizedState!==null&&Sc(t,n,s);else if(t.tag===19)Sc(t,n,s);else if(t.child!==null){t.child.return=t,t=t.child;continue}if(t===s)break e;for(;t.sibling===null;){if(t.return===null||t.return===s)break e;t=t.return}t.sibling.return=t.return,t=t.sibling}a&=1}if(fe(ve,a),!(s.mode&1))s.memoizedState=null;else switch(i){case"forwards":for(n=s.child,i=null;n!==null;)t=n.alternate,t!==null&&di(t)===null&&(i=n),n=n.sibling;n=i,n===null?(i=s.child,s.child=null):(i=n.sibling,n.sibling=null),yr(s,!1,i,n,r);break;case"backwards":for(n=null,i=s.child,s.child=null;i!==null;){if(t=i.alternate,t!==null&&di(t)===null){s.child=i;break}t=i.sibling,i.sibling=n,n=i,i=t}yr(s,!0,n,null,r);break;case"together":yr(s,!1,null,null,void 0);break;default:s.memoizedState=null}return s.child}function Ha(t,s){!(s.mode&1)&&t!==null&&(t.alternate=null,s.alternate=null,s.flags|=2)}function zt(t,s,n){if(t!==null&&(s.dependencies=t.dependencies),Cs|=s.lanes,!(n&s.childLanes))return null;if(t!==null&&s.child!==t.child)throw Error(U(153));if(s.child!==null){for(t=s.child,n=ss(t,t.pendingProps),s.child=n,n.return=s;t.sibling!==null;)t=t.sibling,n=n.sibling=ss(t,t.pendingProps),n.return=s;n.sibling=null}return s.child}function Zp(t,s,n){switch(s.tag){case 3:Lu(s),nn();break;case 5:hu(s);break;case 1:Ve(s.type)&&ai(s);break;case 4:Xl(s,s.stateNode.containerInfo);break;case 10:var a=s.type._context,i=s.memoizedProps.value;fe(li,a._currentValue),a._currentValue=i;break;case 13:if(a=s.memoizedState,a!==null)return a.dehydrated!==null?(fe(ve,ve.current&1),s.flags|=128,null):n&s.child.childLanes?Iu(t,s,n):(fe(ve,ve.current&1),t=zt(t,s,n),t!==null?t.sibling:null);fe(ve,ve.current&1);break;case 19:if(a=(n&s.childLanes)!==0,t.flags&128){if(a)return Du(t,s,n);s.flags|=128}if(i=s.memoizedState,i!==null&&(i.rendering=null,i.tail=null,i.lastEffect=null),fe(ve,ve.current),a)break;return null;case 22:case 23:return s.lanes=0,zu(t,s,n)}return zt(t,s,n)}var Uu,cl,Bu,Hu;Uu=function(t,s){for(var n=s.child;n!==null;){if(n.tag===5||n.tag===6)t.appendChild(n.stateNode);else if(n.tag!==4&&n.child!==null){n.child.return=n,n=n.child;continue}if(n===s)break;for(;n.sibling===null;){if(n.return===null||n.return===s)return;n=n.return}n.sibling.return=n.return,n=n.sibling}};cl=function(){};Bu=function(t,s,n,a){var i=t.memoizedProps;if(i!==a){t=s.stateNode,gs(Nt.current);var r=null;switch(n){case"input":i=Fr(t,i),a=Fr(t,a),r=[];break;case"select":i=ke({},i,{value:void 0}),a=ke({},a,{value:void 0}),r=[];break;case"textarea":i=Pr(t,i),a=Pr(t,a),r=[];break;default:typeof i.onClick!="function"&&typeof a.onClick=="function"&&(t.onclick=si)}zr(n,a);var l;n=null;for(u in i)if(!a.hasOwnProperty(u)&&i.hasOwnProperty(u)&&i[u]!=null)if(u==="style"){var c=i[u];for(l in c)c.hasOwnProperty(l)&&(n||(n={}),n[l]="")}else u!=="dangerouslySetInnerHTML"&&u!=="children"&&u!=="suppressContentEditableWarning"&&u!=="suppressHydrationWarning"&&u!=="autoFocus"&&(In.hasOwnProperty(u)?r||(r=[]):(r=r||[]).push(u,null));for(u in a){var o=a[u];if(c=i!=null?i[u]:void 0,a.hasOwnProperty(u)&&o!==c&&(o!=null||c!=null))if(u==="style")if(c){for(l in c)!c.hasOwnProperty(l)||o&&o.hasOwnProperty(l)||(n||(n={}),n[l]="");for(l in o)o.hasOwnProperty(l)&&c[l]!==o[l]&&(n||(n={}),n[l]=o[l])}else n||(r||(r=[]),r.push(u,n)),n=o;else u==="dangerouslySetInnerHTML"?(o=o?o.__html:void 0,c=c?c.__html:void 0,o!=null&&c!==o&&(r=r||[]).push(u,o)):u==="children"?typeof o!="string"&&typeof o!="number"||(r=r||[]).push(u,""+o):u!=="suppressContentEditableWarning"&&u!=="suppressHydrationWarning"&&(In.hasOwnProperty(u)?(o!=null&&u==="onScroll"&&xe("scroll",t),r||c===o||(r=[])):(r=r||[]).push(u,o))}n&&(r=r||[]).push("style",n);var u=r;(s.updateQueue=u)&&(s.flags|=4)}};Hu=function(t,s,n,a){n!==a&&(s.flags|=4)};function wn(t,s){if(!ye)switch(t.tailMode){case"hidden":s=t.tail;for(var n=null;s!==null;)s.alternate!==null&&(n=s),s=s.sibling;n===null?t.tail=null:n.sibling=null;break;case"collapsed":n=t.tail;for(var a=null;n!==null;)n.alternate!==null&&(a=n),n=n.sibling;a===null?s||t.tail===null?t.tail=null:t.tail.sibling=null:a.sibling=null}}function $e(t){var s=t.alternate!==null&&t.alternate.child===t.child,n=0,a=0;if(s)for(var i=t.child;i!==null;)n|=i.lanes|i.childLanes,a|=i.subtreeFlags&14680064,a|=i.flags&14680064,i.return=t,i=i.sibling;else for(i=t.child;i!==null;)n|=i.lanes|i.childLanes,a|=i.subtreeFlags,a|=i.flags,i.return=t,i=i.sibling;return t.subtreeFlags|=a,t.childLanes=n,s}function ef(t,s,n){var a=s.pendingProps;switch(Vl(s),s.tag){case 2:case 16:case 15:case 0:case 11:case 7:case 8:case 12:case 9:case 14:return $e(s),null;case 1:return Ve(s.type)&&ni(),$e(s),null;case 3:return a=s.stateNode,rn(),ge(We),ge(Oe),eo(),a.pendingContext&&(a.context=a.pendingContext,a.pendingContext=null),(t===null||t.child===null)&&(Ca(s)?s.flags|=4:t===null||t.memoizedState.isDehydrated&&!(s.flags&256)||(s.flags|=1024,ft!==null&&(gl(ft),ft=null))),cl(t,s),$e(s),null;case 5:Zl(s);var i=gs(Jn.current);if(n=s.type,t!==null&&s.stateNode!=null)Bu(t,s,n,a,i),t.ref!==s.ref&&(s.flags|=512,s.flags|=2097152);else{if(!a){if(s.stateNode===null)throw Error(U(166));return $e(s),null}if(t=gs(Nt.current),Ca(s)){a=s.stateNode,n=s.type;var r=s.memoizedProps;switch(a[kt]=s,a[Yn]=r,t=(s.mode&1)!==0,n){case"dialog":xe("cancel",a),xe("close",a);break;case"iframe":case"object":case"embed":xe("load",a);break;case"video":case"audio":for(i=0;i<En.length;i++)xe(En[i],a);break;case"source":xe("error",a);break;case"img":case"image":case"link":xe("error",a),xe("load",a);break;case"details":xe("toggle",a);break;case"input":zo(a,r),xe("invalid",a);break;case"select":a._wrapperState={wasMultiple:!!r.multiple},xe("invalid",a);break;case"textarea":Lo(a,r),xe("invalid",a)}zr(n,r),i=null;for(var l in r)if(r.hasOwnProperty(l)){var c=r[l];l==="children"?typeof c=="string"?a.textContent!==c&&(r.suppressHydrationWarning!==!0&&Na(a.textContent,c,t),i=["children",c]):typeof c=="number"&&a.textContent!==""+c&&(r.suppressHydrationWarning!==!0&&Na(a.textContent,c,t),i=["children",""+c]):In.hasOwnProperty(l)&&c!=null&&l==="onScroll"&&xe("scroll",a)}switch(n){case"input":xa(a),Oo(a,r,!0);break;case"textarea":xa(a),Io(a);break;case"select":case"option":break;default:typeof r.onClick=="function"&&(a.onclick=si)}a=i,s.updateQueue=a,a!==null&&(s.flags|=4)}else{l=i.nodeType===9?i:i.ownerDocument,t==="http://www.w3.org/1999/xhtml"&&(t=gd(n)),t==="http://www.w3.org/1999/xhtml"?n==="script"?(t=l.createElement("div"),t.innerHTML="<script><\/script>",t=t.removeChild(t.firstChild)):typeof a.is=="string"?t=l.createElement(n,{is:a.is}):(t=l.createElement(n),n==="select"&&(l=t,a.multiple?l.multiple=!0:a.size&&(l.size=a.size))):t=l.createElementNS(t,n),t[kt]=s,t[Yn]=a,Uu(t,s,!1,!1),s.stateNode=t;e:{switch(l=Or(n,a),n){case"dialog":xe("cancel",t),xe("close",t),i=a;break;case"iframe":case"object":case"embed":xe("load",t),i=a;break;case"video":case"audio":for(i=0;i<En.length;i++)xe(En[i],t);i=a;break;case"source":xe("error",t),i=a;break;case"img":case"image":case"link":xe("error",t),xe("load",t),i=a;break;case"details":xe("toggle",t),i=a;break;case"input":zo(t,a),i=Fr(t,a),xe("invalid",t);break;case"option":i=a;break;case"select":t._wrapperState={wasMultiple:!!a.multiple},i=ke({},a,{value:void 0}),xe("invalid",t);break;case"textarea":Lo(t,a),i=Pr(t,a),xe("invalid",t);break;default:i=a}zr(n,i),c=i;for(r in c)if(c.hasOwnProperty(r)){var o=c[r];r==="style"?vd(t,o):r==="dangerouslySetInnerHTML"?(o=o?o.__html:void 0,o!=null&&yd(t,o)):r==="children"?typeof o=="string"?(n!=="textarea"||o!=="")&&Dn(t,o):typeof o=="number"&&Dn(t,""+o):r!=="suppressContentEditableWarning"&&r!=="suppressHydrationWarning"&&r!=="autoFocus"&&(In.hasOwnProperty(r)?o!=null&&r==="onScroll"&&xe("scroll",t):o!=null&&Al(t,r,o,l))}switch(n){case"input":xa(t),Oo(t,a,!1);break;case"textarea":xa(t),Io(t);break;case"option":a.value!=null&&t.setAttribute("value",""+ns(a.value));break;case"select":t.multiple=!!a.multiple,r=a.value,r!=null?Ys(t,!!a.multiple,r,!1):a.defaultValue!=null&&Ys(t,!!a.multiple,a.defaultValue,!0);break;default:typeof i.onClick=="function"&&(t.onclick=si)}switch(n){case"button":case"input":case"select":case"textarea":a=!!a.autoFocus;break e;case"img":a=!0;break e;default:a=!1}}a&&(s.flags|=4)}s.ref!==null&&(s.flags|=512,s.flags|=2097152)}return $e(s),null;case 6:if(t&&s.stateNode!=null)Hu(t,s,t.memoizedProps,a);else{if(typeof a!="string"&&s.stateNode===null)throw Error(U(166));if(n=gs(Jn.current),gs(Nt.current),Ca(s)){if(a=s.stateNode,n=s.memoizedProps,a[kt]=s,(r=a.nodeValue!==n)&&(t=Ge,t!==null))switch(t.tag){case 3:Na(a.nodeValue,n,(t.mode&1)!==0);break;case 5:t.memoizedProps.suppressHydrationWarning!==!0&&Na(a.nodeValue,n,(t.mode&1)!==0)}r&&(s.flags|=4)}else a=(n.nodeType===9?n:n.ownerDocument).createTextNode(a),a[kt]=s,s.stateNode=a}return $e(s),null;case 13:if(ge(ve),a=s.memoizedState,t===null||t.memoizedState!==null&&t.memoizedState.dehydrated!==null){if(ye&&Ye!==null&&s.mode&1&&!(s.flags&128))lu(),nn(),s.flags|=98560,r=!1;else if(r=Ca(s),a!==null&&a.dehydrated!==null){if(t===null){if(!r)throw Error(U(318));if(r=s.memoizedState,r=r!==null?r.dehydrated:null,!r)throw Error(U(317));r[kt]=s}else nn(),!(s.flags&128)&&(s.memoizedState=null),s.flags|=4;$e(s),r=!1}else ft!==null&&(gl(ft),ft=null),r=!0;if(!r)return s.flags&65536?s:null}return s.flags&128?(s.lanes=n,s):(a=a!==null,a!==(t!==null&&t.memoizedState!==null)&&a&&(s.child.flags|=8192,s.mode&1&&(t===null||ve.current&1?Ee===0&&(Ee=3):mo())),s.updateQueue!==null&&(s.flags|=4),$e(s),null);case 4:return rn(),cl(t,s),t===null&&Kn(s.stateNode.containerInfo),$e(s),null;case 10:return Yl(s.type._context),$e(s),null;case 17:return Ve(s.type)&&ni(),$e(s),null;case 19:if(ge(ve),r=s.memoizedState,r===null)return $e(s),null;if(a=(s.flags&128)!==0,l=r.rendering,l===null)if(a)wn(r,!1);else{if(Ee!==0||t!==null&&t.flags&128)for(t=s.child;t!==null;){if(l=di(t),l!==null){for(s.flags|=128,wn(r,!1),a=l.updateQueue,a!==null&&(s.updateQueue=a,s.flags|=4),s.subtreeFlags=0,a=n,n=s.child;n!==null;)r=n,t=a,r.flags&=14680066,l=r.alternate,l===null?(r.childLanes=0,r.lanes=t,r.child=null,r.subtreeFlags=0,r.memoizedProps=null,r.memoizedState=null,r.updateQueue=null,r.dependencies=null,r.stateNode=null):(r.childLanes=l.childLanes,r.lanes=l.lanes,r.child=l.child,r.subtreeFlags=0,r.deletions=null,r.memoizedProps=l.memoizedProps,r.memoizedState=l.memoizedState,r.updateQueue=l.updateQueue,r.type=l.type,t=l.dependencies,r.dependencies=t===null?null:{lanes:t.lanes,firstContext:t.firstContext}),n=n.sibling;return fe(ve,ve.current&1|2),s.child}t=t.sibling}r.tail!==null&&Ne()>on&&(s.flags|=128,a=!0,wn(r,!1),s.lanes=4194304)}else{if(!a)if(t=di(l),t!==null){if(s.flags|=128,a=!0,n=t.updateQueue,n!==null&&(s.updateQueue=n,s.flags|=4),wn(r,!0),r.tail===null&&r.tailMode==="hidden"&&!l.alternate&&!ye)return $e(s),null}else 2*Ne()-r.renderingStartTime>on&&n!==1073741824&&(s.flags|=128,a=!0,wn(r,!1),s.lanes=4194304);r.isBackwards?(l.sibling=s.child,s.child=l):(n=r.last,n!==null?n.sibling=l:s.child=l,r.last=l)}return r.tail!==null?(s=r.tail,r.rendering=s,r.tail=s.sibling,r.renderingStartTime=Ne(),s.sibling=null,n=ve.current,fe(ve,a?n&1|2:n&1),s):($e(s),null);case 22:case 23:return ho(),a=s.memoizedState!==null,t!==null&&t.memoizedState!==null!==a&&(s.flags|=8192),a&&s.mode&1?Qe&1073741824&&($e(s),s.subtreeFlags&6&&(s.flags|=8192)):$e(s),null;case 24:return null;case 25:return null}throw Error(U(156,s.tag))}function tf(t,s){switch(Vl(s),s.tag){case 1:return Ve(s.type)&&ni(),t=s.flags,t&65536?(s.flags=t&-65537|128,s):null;case 3:return rn(),ge(We),ge(Oe),eo(),t=s.flags,t&65536&&!(t&128)?(s.flags=t&-65537|128,s):null;case 5:return Zl(s),null;case 13:if(ge(ve),t=s.memoizedState,t!==null&&t.dehydrated!==null){if(s.alternate===null)throw Error(U(340));nn()}return t=s.flags,t&65536?(s.flags=t&-65537|128,s):null;case 19:return ge(ve),null;case 4:return rn(),null;case 10:return Yl(s.type._context),null;case 22:case 23:return ho(),null;case 24:return null;default:return null}}var Ea=!1,ze=!1,sf=typeof WeakSet=="function"?WeakSet:Set,q=null;function Ks(t,s){var n=t.ref;if(n!==null)if(typeof n=="function")try{n(null)}catch(a){be(t,s,a)}else n.current=null}function dl(t,s,n){try{n()}catch(a){be(t,s,a)}}var Ec=!1;function nf(t,s){if(Kr=Za,t=Qd(),Hl(t)){if("selectionStart"in t)var n={start:t.selectionStart,end:t.selectionEnd};else e:{n=(n=t.ownerDocument)&&n.defaultView||window;var a=n.getSelection&&n.getSelection();if(a&&a.rangeCount!==0){n=a.anchorNode;var i=a.anchorOffset,r=a.focusNode;a=a.focusOffset;try{n.nodeType,r.nodeType}catch{n=null;break e}var l=0,c=-1,o=-1,u=0,p=0,m=t,d=null;t:for(;;){for(var v;m!==n||i!==0&&m.nodeType!==3||(c=l+i),m!==r||a!==0&&m.nodeType!==3||(o=l+a),m.nodeType===3&&(l+=m.nodeValue.length),(v=m.firstChild)!==null;)d=m,m=v;for(;;){if(m===t)break t;if(d===n&&++u===i&&(c=l),d===r&&++p===a&&(o=l),(v=m.nextSibling)!==null)break;m=d,d=m.parentNode}m=v}n=c===-1||o===-1?null:{start:c,end:o}}else n=null}n=n||{start:0,end:0}}else n=null;for(Qr={focusedElem:t,selectionRange:n},Za=!1,q=s;q!==null;)if(s=q,t=s.child,(s.subtreeFlags&1028)!==0&&t!==null)t.return=s,q=t;else for(;q!==null;){s=q;try{var h=s.alternate;if(s.flags&1024)switch(s.tag){case 0:case 11:case 15:break;case 1:if(h!==null){var x=h.memoizedProps,g=h.memoizedState,j=s.stateNode,w=j.getSnapshotBeforeUpdate(s.elementType===s.type?x:mt(s.type,x),g);j.__reactInternalSnapshotBeforeUpdate=w}break;case 3:var k=s.stateNode.containerInfo;k.nodeType===1?k.textContent="":k.nodeType===9&&k.documentElement&&k.removeChild(k.documentElement);break;case 5:case 6:case 4:case 17:break;default:throw Error(U(163))}}catch(y){be(s,s.return,y)}if(t=s.sibling,t!==null){t.return=s.return,q=t;break}q=s.return}return h=Ec,Ec=!1,h}function $n(t,s,n){var a=s.updateQueue;if(a=a!==null?a.lastEffect:null,a!==null){var i=a=a.next;do{if((i.tag&t)===t){var r=i.destroy;i.destroy=void 0,r!==void 0&&dl(s,n,r)}i=i.next}while(i!==a)}}function $i(t,s){if(s=s.updateQueue,s=s!==null?s.lastEffect:null,s!==null){var n=s=s.next;do{if((n.tag&t)===t){var a=n.create;n.destroy=a()}n=n.next}while(n!==s)}}function ul(t){var s=t.ref;if(s!==null){var n=t.stateNode;switch(t.tag){case 5:t=n;break;default:t=n}typeof s=="function"?s(t):s.current=t}}function Wu(t){var s=t.alternate;s!==null&&(t.alternate=null,Wu(s)),t.child=null,t.deletions=null,t.sibling=null,t.tag===5&&(s=t.stateNode,s!==null&&(delete s[kt],delete s[Yn],delete s[Jr],delete s[Ip],delete s[Dp])),t.stateNode=null,t.return=null,t.dependencies=null,t.memoizedProps=null,t.memoizedState=null,t.pendingProps=null,t.stateNode=null,t.updateQueue=null}function Vu(t){return t.tag===5||t.tag===3||t.tag===4}function Tc(t){e:for(;;){for(;t.sibling===null;){if(t.return===null||Vu(t.return))return null;t=t.return}for(t.sibling.return=t.return,t=t.sibling;t.tag!==5&&t.tag!==6&&t.tag!==18;){if(t.flags&2||t.child===null||t.tag===4)continue e;t.child.return=t,t=t.child}if(!(t.flags&2))return t.stateNode}}function hl(t,s,n){var a=t.tag;if(a===5||a===6)t=t.stateNode,s?n.nodeType===8?n.parentNode.insertBefore(t,s):n.insertBefore(t,s):(n.nodeType===8?(s=n.parentNode,s.insertBefore(t,n)):(s=n,s.appendChild(t)),n=n._reactRootContainer,n!=null||s.onclick!==null||(s.onclick=si));else if(a!==4&&(t=t.child,t!==null))for(hl(t,s,n),t=t.sibling;t!==null;)hl(t,s,n),t=t.sibling}function ml(t,s,n){var a=t.tag;if(a===5||a===6)t=t.stateNode,s?n.insertBefore(t,s):n.appendChild(t);else if(a!==4&&(t=t.child,t!==null))for(ml(t,s,n),t=t.sibling;t!==null;)ml(t,s,n),t=t.sibling}var Fe=null,pt=!1;function Bt(t,s,n){for(n=n.child;n!==null;)qu(t,s,n),n=n.sibling}function qu(t,s,n){if(bt&&typeof bt.onCommitFiberUnmount=="function")try{bt.onCommitFiberUnmount(Si,n)}catch{}switch(n.tag){case 5:ze||Ks(n,s);case 6:var a=Fe,i=pt;Fe=null,Bt(t,s,n),Fe=a,pt=i,Fe!==null&&(pt?(t=Fe,n=n.stateNode,t.nodeType===8?t.parentNode.removeChild(n):t.removeChild(n)):Fe.removeChild(n.stateNode));break;case 18:Fe!==null&&(pt?(t=Fe,n=n.stateNode,t.nodeType===8?ur(t.parentNode,n):t.nodeType===1&&ur(t,n),Wn(t)):ur(Fe,n.stateNode));break;case 4:a=Fe,i=pt,Fe=n.stateNode.containerInfo,pt=!0,Bt(t,s,n),Fe=a,pt=i;break;case 0:case 11:case 14:case 15:if(!ze&&(a=n.updateQueue,a!==null&&(a=a.lastEffect,a!==null))){i=a=a.next;do{var r=i,l=r.destroy;r=r.tag,l!==void 0&&(r&2||r&4)&&dl(n,s,l),i=i.next}while(i!==a)}Bt(t,s,n);break;case 1:if(!ze&&(Ks(n,s),a=n.stateNode,typeof a.componentWillUnmount=="function"))try{a.props=n.memoizedProps,a.state=n.memoizedState,a.componentWillUnmount()}catch(c){be(n,s,c)}Bt(t,s,n);break;case 21:Bt(t,s,n);break;case 22:n.mode&1?(ze=(a=ze)||n.memoizedState!==null,Bt(t,s,n),ze=a):Bt(t,s,n);break;default:Bt(t,s,n)}}function Ac(t){var s=t.updateQueue;if(s!==null){t.updateQueue=null;var n=t.stateNode;n===null&&(n=t.stateNode=new sf),s.forEach(function(a){var i=mf.bind(null,t,a);n.has(a)||(n.add(a),a.then(i,i))})}}function ht(t,s){var n=s.deletions;if(n!==null)for(var a=0;a<n.length;a++){var i=n[a];try{var r=t,l=s,c=l;e:for(;c!==null;){switch(c.tag){case 5:Fe=c.stateNode,pt=!1;break e;case 3:Fe=c.stateNode.containerInfo,pt=!0;break e;case 4:Fe=c.stateNode.containerInfo,pt=!0;break e}c=c.return}if(Fe===null)throw Error(U(160));qu(r,l,i),Fe=null,pt=!1;var o=i.alternate;o!==null&&(o.return=null),i.return=null}catch(u){be(i,s,u)}}if(s.subtreeFlags&12854)for(s=s.child;s!==null;)Ku(s,t),s=s.sibling}function Ku(t,s){var n=t.alternate,a=t.flags;switch(t.tag){case 0:case 11:case 14:case 15:if(ht(s,t),vt(t),a&4){try{$n(3,t,t.return),$i(3,t)}catch(x){be(t,t.return,x)}try{$n(5,t,t.return)}catch(x){be(t,t.return,x)}}break;case 1:ht(s,t),vt(t),a&512&&n!==null&&Ks(n,n.return);break;case 5:if(ht(s,t),vt(t),a&512&&n!==null&&Ks(n,n.return),t.flags&32){var i=t.stateNode;try{Dn(i,"")}catch(x){be(t,t.return,x)}}if(a&4&&(i=t.stateNode,i!=null)){var r=t.memoizedProps,l=n!==null?n.memoizedProps:r,c=t.type,o=t.updateQueue;if(t.updateQueue=null,o!==null)try{c==="input"&&r.type==="radio"&&r.name!=null&&fd(i,r),Or(c,l);var u=Or(c,r);for(l=0;l<o.length;l+=2){var p=o[l],m=o[l+1];p==="style"?vd(i,m):p==="dangerouslySetInnerHTML"?yd(i,m):p==="children"?Dn(i,m):Al(i,p,m,u)}switch(c){case"input":Mr(i,r);break;case"textarea":xd(i,r);break;case"select":var d=i._wrapperState.wasMultiple;i._wrapperState.wasMultiple=!!r.multiple;var v=r.value;v!=null?Ys(i,!!r.multiple,v,!1):d!==!!r.multiple&&(r.defaultValue!=null?Ys(i,!!r.multiple,r.defaultValue,!0):Ys(i,!!r.multiple,r.multiple?[]:"",!1))}i[Yn]=r}catch(x){be(t,t.return,x)}}break;case 6:if(ht(s,t),vt(t),a&4){if(t.stateNode===null)throw Error(U(162));i=t.stateNode,r=t.memoizedProps;try{i.nodeValue=r}catch(x){be(t,t.return,x)}}break;case 3:if(ht(s,t),vt(t),a&4&&n!==null&&n.memoizedState.isDehydrated)try{Wn(s.containerInfo)}catch(x){be(t,t.return,x)}break;case 4:ht(s,t),vt(t);break;case 13:ht(s,t),vt(t),i=t.child,i.flags&8192&&(r=i.memoizedState!==null,i.stateNode.isHidden=r,!r||i.alternate!==null&&i.alternate.memoizedState!==null||(co=Ne())),a&4&&Ac(t);break;case 22:if(p=n!==null&&n.memoizedState!==null,t.mode&1?(ze=(u=ze)||p,ht(s,t),ze=u):ht(s,t),vt(t),a&8192){if(u=t.memoizedState!==null,(t.stateNode.isHidden=u)&&!p&&t.mode&1)for(q=t,p=t.child;p!==null;){for(m=q=p;q!==null;){switch(d=q,v=d.child,d.tag){case 0:case 11:case 14:case 15:$n(4,d,d.return);break;case 1:Ks(d,d.return);var h=d.stateNode;if(typeof h.componentWillUnmount=="function"){a=d,n=d.return;try{s=a,h.props=s.memoizedProps,h.state=s.memoizedState,h.componentWillUnmount()}catch(x){be(a,n,x)}}break;case 5:Ks(d,d.return);break;case 22:if(d.memoizedState!==null){Mc(m);continue}}v!==null?(v.return=d,q=v):Mc(m)}p=p.sibling}e:for(p=null,m=t;;){if(m.tag===5){if(p===null){p=m;try{i=m.stateNode,u?(r=i.style,typeof r.setProperty=="function"?r.setProperty("display","none","important"):r.display="none"):(c=m.stateNode,o=m.memoizedProps.style,l=o!=null&&o.hasOwnProperty("display")?o.display:null,c.style.display=jd("display",l))}catch(x){be(t,t.return,x)}}}else if(m.tag===6){if(p===null)try{m.stateNode.nodeValue=u?"":m.memoizedProps}catch(x){be(t,t.return,x)}}else if((m.tag!==22&&m.tag!==23||m.memoizedState===null||m===t)&&m.child!==null){m.child.return=m,m=m.child;continue}if(m===t)break e;for(;m.sibling===null;){if(m.return===null||m.return===t)break e;p===m&&(p=null),m=m.return}p===m&&(p=null),m.sibling.return=m.return,m=m.sibling}}break;case 19:ht(s,t),vt(t),a&4&&Ac(t);break;case 21:break;default:ht(s,t),vt(t)}}function vt(t){var s=t.flags;if(s&2){try{e:{for(var n=t.return;n!==null;){if(Vu(n)){var a=n;break e}n=n.return}throw Error(U(160))}switch(a.tag){case 5:var i=a.stateNode;a.flags&32&&(Dn(i,""),a.flags&=-33);var r=Tc(t);ml(t,r,i);break;case 3:case 4:var l=a.stateNode.containerInfo,c=Tc(t);hl(t,c,l);break;default:throw Error(U(161))}}catch(o){be(t,t.return,o)}t.flags&=-3}s&4096&&(t.flags&=-4097)}function af(t,s,n){q=t,Qu(t)}function Qu(t,s,n){for(var a=(t.mode&1)!==0;q!==null;){var i=q,r=i.child;if(i.tag===22&&a){var l=i.memoizedState!==null||Ea;if(!l){var c=i.alternate,o=c!==null&&c.memoizedState!==null||ze;c=Ea;var u=ze;if(Ea=l,(ze=o)&&!u)for(q=i;q!==null;)l=q,o=l.child,l.tag===22&&l.memoizedState!==null?Rc(i):o!==null?(o.return=l,q=o):Rc(i);for(;r!==null;)q=r,Qu(r),r=r.sibling;q=i,Ea=c,ze=u}Fc(t)}else i.subtreeFlags&8772&&r!==null?(r.return=i,q=r):Fc(t)}}function Fc(t){for(;q!==null;){var s=q;if(s.flags&8772){var n=s.alternate;try{if(s.flags&8772)switch(s.tag){case 0:case 11:case 15:ze||$i(5,s);break;case 1:var a=s.stateNode;if(s.flags&4&&!ze)if(n===null)a.componentDidMount();else{var i=s.elementType===s.type?n.memoizedProps:mt(s.type,n.memoizedProps);a.componentDidUpdate(i,n.memoizedState,a.__reactInternalSnapshotBeforeUpdate)}var r=s.updateQueue;r!==null&&fc(s,r,a);break;case 3:var l=s.updateQueue;if(l!==null){if(n=null,s.child!==null)switch(s.child.tag){case 5:n=s.child.stateNode;break;case 1:n=s.child.stateNode}fc(s,l,n)}break;case 5:var c=s.stateNode;if(n===null&&s.flags&4){n=c;var o=s.memoizedProps;switch(s.type){case"button":case"input":case"select":case"textarea":o.autoFocus&&n.focus();break;case"img":o.src&&(n.src=o.src)}}break;case 6:break;case 4:break;case 12:break;case 13:if(s.memoizedState===null){var u=s.alternate;if(u!==null){var p=u.memoizedState;if(p!==null){var m=p.dehydrated;m!==null&&Wn(m)}}}break;case 19:case 17:case 21:case 22:case 23:case 25:break;default:throw Error(U(163))}ze||s.flags&512&&ul(s)}catch(d){be(s,s.return,d)}}if(s===t){q=null;break}if(n=s.sibling,n!==null){n.return=s.return,q=n;break}q=s.return}}function Mc(t){for(;q!==null;){var s=q;if(s===t){q=null;break}var n=s.sibling;if(n!==null){n.return=s.return,q=n;break}q=s.return}}function Rc(t){for(;q!==null;){var s=q;try{switch(s.tag){case 0:case 11:case 15:var n=s.return;try{$i(4,s)}catch(o){be(s,n,o)}break;case 1:var a=s.stateNode;if(typeof a.componentDidMount=="function"){var i=s.return;try{a.componentDidMount()}catch(o){be(s,i,o)}}var r=s.return;try{ul(s)}catch(o){be(s,r,o)}break;case 5:var l=s.return;try{ul(s)}catch(o){be(s,l,o)}}}catch(o){be(s,s.return,o)}if(s===t){q=null;break}var c=s.sibling;if(c!==null){c.return=s.return,q=c;break}q=s.return}}var rf=Math.ceil,mi=Dt.ReactCurrentDispatcher,lo=Dt.ReactCurrentOwner,rt=Dt.ReactCurrentBatchConfig,re=0,Ae=null,Ce=null,Me=0,Qe=0,Qs=ds(0),Ee=0,ta=null,Cs=0,zi=0,oo=0,zn=null,Be=null,co=0,on=1/0,St=null,pi=!1,pl=null,es=null,Ta=!1,Qt=null,fi=0,On=0,fl=null,Wa=-1,Va=0;function Ie(){return re&6?Ne():Wa!==-1?Wa:Wa=Ne()}function ts(t){return t.mode&1?re&2&&Me!==0?Me&-Me:Bp.transition!==null?(Va===0&&(Va=Md()),Va):(t=ue,t!==0||(t=window.event,t=t===void 0?16:Id(t.type)),t):1}function gt(t,s,n,a){if(50<On)throw On=0,fl=null,Error(U(185));ra(t,n,a),(!(re&2)||t!==Ae)&&(t===Ae&&(!(re&2)&&(zi|=n),Ee===4&&qt(t,Me)),qe(t,a),n===1&&re===0&&!(s.mode&1)&&(on=Ne()+500,Mi&&us()))}function qe(t,s){var n=t.callbackNode;Bm(t,s);var a=Xa(t,t===Ae?Me:0);if(a===0)n!==null&&Bo(n),t.callbackNode=null,t.callbackPriority=0;else if(s=a&-a,t.callbackPriority!==s){if(n!=null&&Bo(n),s===1)t.tag===0?Up(Pc.bind(null,t)):au(Pc.bind(null,t)),Op(function(){!(re&6)&&us()}),n=null;else{switch(Rd(a)){case 1:n=$l;break;case 4:n=Ad;break;case 16:n=Ja;break;case 536870912:n=Fd;break;default:n=Ja}n=sh(n,Yu.bind(null,t))}t.callbackPriority=s,t.callbackNode=n}}function Yu(t,s){if(Wa=-1,Va=0,re&6)throw Error(U(327));var n=t.callbackNode;if(en()&&t.callbackNode!==n)return null;var a=Xa(t,t===Ae?Me:0);if(a===0)return null;if(a&30||a&t.expiredLanes||s)s=xi(t,a);else{s=a;var i=re;re|=2;var r=Ju();(Ae!==t||Me!==s)&&(St=null,on=Ne()+500,js(t,s));do try{cf();break}catch(c){Gu(t,c)}while(!0);Ql(),mi.current=r,re=i,Ce!==null?s=0:(Ae=null,Me=0,s=Ee)}if(s!==0){if(s===2&&(i=Br(t),i!==0&&(a=i,s=xl(t,i))),s===1)throw n=ta,js(t,0),qt(t,a),qe(t,Ne()),n;if(s===6)qt(t,a);else{if(i=t.current.alternate,!(a&30)&&!lf(i)&&(s=xi(t,a),s===2&&(r=Br(t),r!==0&&(a=r,s=xl(t,r))),s===1))throw n=ta,js(t,0),qt(t,a),qe(t,Ne()),n;switch(t.finishedWork=i,t.finishedLanes=a,s){case 0:case 1:throw Error(U(345));case 2:ps(t,Be,St);break;case 3:if(qt(t,a),(a&130023424)===a&&(s=co+500-Ne(),10<s)){if(Xa(t,0)!==0)break;if(i=t.suspendedLanes,(i&a)!==a){Ie(),t.pingedLanes|=t.suspendedLanes&i;break}t.timeoutHandle=Gr(ps.bind(null,t,Be,St),s);break}ps(t,Be,St);break;case 4:if(qt(t,a),(a&4194240)===a)break;for(s=t.eventTimes,i=-1;0<a;){var l=31-xt(a);r=1<<l,l=s[l],l>i&&(i=l),a&=~r}if(a=i,a=Ne()-a,a=(120>a?120:480>a?480:1080>a?1080:1920>a?1920:3e3>a?3e3:4320>a?4320:1960*rf(a/1960))-a,10<a){t.timeoutHandle=Gr(ps.bind(null,t,Be,St),a);break}ps(t,Be,St);break;case 5:ps(t,Be,St);break;default:throw Error(U(329))}}}return qe(t,Ne()),t.callbackNode===n?Yu.bind(null,t):null}function xl(t,s){var n=zn;return t.current.memoizedState.isDehydrated&&(js(t,s).flags|=256),t=xi(t,s),t!==2&&(s=Be,Be=n,s!==null&&gl(s)),t}function gl(t){Be===null?Be=t:Be.push.apply(Be,t)}function lf(t){for(var s=t;;){if(s.flags&16384){var n=s.updateQueue;if(n!==null&&(n=n.stores,n!==null))for(var a=0;a<n.length;a++){var i=n[a],r=i.getSnapshot;i=i.value;try{if(!yt(r(),i))return!1}catch{return!1}}}if(n=s.child,s.subtreeFlags&16384&&n!==null)n.return=s,s=n;else{if(s===t)break;for(;s.sibling===null;){if(s.return===null||s.return===t)return!0;s=s.return}s.sibling.return=s.return,s=s.sibling}}return!0}function qt(t,s){for(s&=~oo,s&=~zi,t.suspendedLanes|=s,t.pingedLanes&=~s,t=t.expirationTimes;0<s;){var n=31-xt(s),a=1<<n;t[n]=-1,s&=~a}}function Pc(t){if(re&6)throw Error(U(327));en();var s=Xa(t,0);if(!(s&1))return qe(t,Ne()),null;var n=xi(t,s);if(t.tag!==0&&n===2){var a=Br(t);a!==0&&(s=a,n=xl(t,a))}if(n===1)throw n=ta,js(t,0),qt(t,s),qe(t,Ne()),n;if(n===6)throw Error(U(345));return t.finishedWork=t.current.alternate,t.finishedLanes=s,ps(t,Be,St),qe(t,Ne()),null}function uo(t,s){var n=re;re|=1;try{return t(s)}finally{re=n,re===0&&(on=Ne()+500,Mi&&us())}}function _s(t){Qt!==null&&Qt.tag===0&&!(re&6)&&en();var s=re;re|=1;var n=rt.transition,a=ue;try{if(rt.transition=null,ue=1,t)return t()}finally{ue=a,rt.transition=n,re=s,!(re&6)&&us()}}function ho(){Qe=Qs.current,ge(Qs)}function js(t,s){t.finishedWork=null,t.finishedLanes=0;var n=t.timeoutHandle;if(n!==-1&&(t.timeoutHandle=-1,zp(n)),Ce!==null)for(n=Ce.return;n!==null;){var a=n;switch(Vl(a),a.tag){case 1:a=a.type.childContextTypes,a!=null&&ni();break;case 3:rn(),ge(We),ge(Oe),eo();break;case 5:Zl(a);break;case 4:rn();break;case 13:ge(ve);break;case 19:ge(ve);break;case 10:Yl(a.type._context);break;case 22:case 23:ho()}n=n.return}if(Ae=t,Ce=t=ss(t.current,null),Me=Qe=s,Ee=0,ta=null,oo=zi=Cs=0,Be=zn=null,xs!==null){for(s=0;s<xs.length;s++)if(n=xs[s],a=n.interleaved,a!==null){n.interleaved=null;var i=a.next,r=n.pending;if(r!==null){var l=r.next;r.next=i,a.next=l}n.pending=a}xs=null}return t}function Gu(t,s){do{var n=Ce;try{if(Ql(),Ua.current=hi,ui){for(var a=we.memoizedState;a!==null;){var i=a.queue;i!==null&&(i.pending=null),a=a.next}ui=!1}if(Ns=0,Te=Se=we=null,Pn=!1,Xn=0,lo.current=null,n===null||n.return===null){Ee=1,ta=s,Ce=null;break}e:{var r=t,l=n.return,c=n,o=s;if(s=Me,c.flags|=32768,o!==null&&typeof o=="object"&&typeof o.then=="function"){var u=o,p=c,m=p.tag;if(!(p.mode&1)&&(m===0||m===11||m===15)){var d=p.alternate;d?(p.updateQueue=d.updateQueue,p.memoizedState=d.memoizedState,p.lanes=d.lanes):(p.updateQueue=null,p.memoizedState=null)}var v=wc(l);if(v!==null){v.flags&=-257,kc(v,l,c,r,s),v.mode&1&&vc(r,u,s),s=v,o=u;var h=s.updateQueue;if(h===null){var x=new Set;x.add(o),s.updateQueue=x}else h.add(o);break e}else{if(!(s&1)){vc(r,u,s),mo();break e}o=Error(U(426))}}else if(ye&&c.mode&1){var g=wc(l);if(g!==null){!(g.flags&65536)&&(g.flags|=256),kc(g,l,c,r,s),ql(ln(o,c));break e}}r=o=ln(o,c),Ee!==4&&(Ee=2),zn===null?zn=[r]:zn.push(r),r=l;do{switch(r.tag){case 3:r.flags|=65536,s&=-s,r.lanes|=s;var j=Ru(r,o,s);pc(r,j);break e;case 1:c=o;var w=r.type,k=r.stateNode;if(!(r.flags&128)&&(typeof w.getDerivedStateFromError=="function"||k!==null&&typeof k.componentDidCatch=="function"&&(es===null||!es.has(k)))){r.flags|=65536,s&=-s,r.lanes|=s;var y=Pu(r,c,s);pc(r,y);break e}}r=r.return}while(r!==null)}Zu(n)}catch(b){s=b,Ce===n&&n!==null&&(Ce=n=n.return);continue}break}while(!0)}function Ju(){var t=mi.current;return mi.current=hi,t===null?hi:t}function mo(){(Ee===0||Ee===3||Ee===2)&&(Ee=4),Ae===null||!(Cs&268435455)&&!(zi&268435455)||qt(Ae,Me)}function xi(t,s){var n=re;re|=2;var a=Ju();(Ae!==t||Me!==s)&&(St=null,js(t,s));do try{of();break}catch(i){Gu(t,i)}while(!0);if(Ql(),re=n,mi.current=a,Ce!==null)throw Error(U(261));return Ae=null,Me=0,Ee}function of(){for(;Ce!==null;)Xu(Ce)}function cf(){for(;Ce!==null&&!Rm();)Xu(Ce)}function Xu(t){var s=th(t.alternate,t,Qe);t.memoizedProps=t.pendingProps,s===null?Zu(t):Ce=s,lo.current=null}function Zu(t){var s=t;do{var n=s.alternate;if(t=s.return,s.flags&32768){if(n=tf(n,s),n!==null){n.flags&=32767,Ce=n;return}if(t!==null)t.flags|=32768,t.subtreeFlags=0,t.deletions=null;else{Ee=6,Ce=null;return}}else if(n=ef(n,s,Qe),n!==null){Ce=n;return}if(s=s.sibling,s!==null){Ce=s;return}Ce=s=t}while(s!==null);Ee===0&&(Ee=5)}function ps(t,s,n){var a=ue,i=rt.transition;try{rt.transition=null,ue=1,df(t,s,n,a)}finally{rt.transition=i,ue=a}return null}function df(t,s,n,a){do en();while(Qt!==null);if(re&6)throw Error(U(327));n=t.finishedWork;var i=t.finishedLanes;if(n===null)return null;if(t.finishedWork=null,t.finishedLanes=0,n===t.current)throw Error(U(177));t.callbackNode=null,t.callbackPriority=0;var r=n.lanes|n.childLanes;if(Hm(t,r),t===Ae&&(Ce=Ae=null,Me=0),!(n.subtreeFlags&2064)&&!(n.flags&2064)||Ta||(Ta=!0,sh(Ja,function(){return en(),null})),r=(n.flags&15990)!==0,n.subtreeFlags&15990||r){r=rt.transition,rt.transition=null;var l=ue;ue=1;var c=re;re|=4,lo.current=null,nf(t,n),Ku(n,t),Tp(Qr),Za=!!Kr,Qr=Kr=null,t.current=n,af(n),Pm(),re=c,ue=l,rt.transition=r}else t.current=n;if(Ta&&(Ta=!1,Qt=t,fi=i),r=t.pendingLanes,r===0&&(es=null),Om(n.stateNode),qe(t,Ne()),s!==null)for(a=t.onRecoverableError,n=0;n<s.length;n++)i=s[n],a(i.value,{componentStack:i.stack,digest:i.digest});if(pi)throw pi=!1,t=pl,pl=null,t;return fi&1&&t.tag!==0&&en(),r=t.pendingLanes,r&1?t===fl?On++:(On=0,fl=t):On=0,us(),null}function en(){if(Qt!==null){var t=Rd(fi),s=rt.transition,n=ue;try{if(rt.transition=null,ue=16>t?16:t,Qt===null)var a=!1;else{if(t=Qt,Qt=null,fi=0,re&6)throw Error(U(331));var i=re;for(re|=4,q=t.current;q!==null;){var r=q,l=r.child;if(q.flags&16){var c=r.deletions;if(c!==null){for(var o=0;o<c.length;o++){var u=c[o];for(q=u;q!==null;){var p=q;switch(p.tag){case 0:case 11:case 15:$n(8,p,r)}var m=p.child;if(m!==null)m.return=p,q=m;else for(;q!==null;){p=q;var d=p.sibling,v=p.return;if(Wu(p),p===u){q=null;break}if(d!==null){d.return=v,q=d;break}q=v}}}var h=r.alternate;if(h!==null){var x=h.child;if(x!==null){h.child=null;do{var g=x.sibling;x.sibling=null,x=g}while(x!==null)}}q=r}}if(r.subtreeFlags&2064&&l!==null)l.return=r,q=l;else e:for(;q!==null;){if(r=q,r.flags&2048)switch(r.tag){case 0:case 11:case 15:$n(9,r,r.return)}var j=r.sibling;if(j!==null){j.return=r.return,q=j;break e}q=r.return}}var w=t.current;for(q=w;q!==null;){l=q;var k=l.child;if(l.subtreeFlags&2064&&k!==null)k.return=l,q=k;else e:for(l=w;q!==null;){if(c=q,c.flags&2048)try{switch(c.tag){case 0:case 11:case 15:$i(9,c)}}catch(b){be(c,c.return,b)}if(c===l){q=null;break e}var y=c.sibling;if(y!==null){y.return=c.return,q=y;break e}q=c.return}}if(re=i,us(),bt&&typeof bt.onPostCommitFiberRoot=="function")try{bt.onPostCommitFiberRoot(Si,t)}catch{}a=!0}return a}finally{ue=n,rt.transition=s}}return!1}function $c(t,s,n){s=ln(n,s),s=Ru(t,s,1),t=Zt(t,s,1),s=Ie(),t!==null&&(ra(t,1,s),qe(t,s))}function be(t,s,n){if(t.tag===3)$c(t,t,n);else for(;s!==null;){if(s.tag===3){$c(s,t,n);break}else if(s.tag===1){var a=s.stateNode;if(typeof s.type.getDerivedStateFromError=="function"||typeof a.componentDidCatch=="function"&&(es===null||!es.has(a))){t=ln(n,t),t=Pu(s,t,1),s=Zt(s,t,1),t=Ie(),s!==null&&(ra(s,1,t),qe(s,t));break}}s=s.return}}function uf(t,s,n){var a=t.pingCache;a!==null&&a.delete(s),s=Ie(),t.pingedLanes|=t.suspendedLanes&n,Ae===t&&(Me&n)===n&&(Ee===4||Ee===3&&(Me&130023424)===Me&&500>Ne()-co?js(t,0):oo|=n),qe(t,s)}function eh(t,s){s===0&&(t.mode&1?(s=ja,ja<<=1,!(ja&130023424)&&(ja=4194304)):s=1);var n=Ie();t=$t(t,s),t!==null&&(ra(t,s,n),qe(t,n))}function hf(t){var s=t.memoizedState,n=0;s!==null&&(n=s.retryLane),eh(t,n)}function mf(t,s){var n=0;switch(t.tag){case 13:var a=t.stateNode,i=t.memoizedState;i!==null&&(n=i.retryLane);break;case 19:a=t.stateNode;break;default:throw Error(U(314))}a!==null&&a.delete(s),eh(t,n)}var th;th=function(t,s,n){if(t!==null)if(t.memoizedProps!==s.pendingProps||We.current)He=!0;else{if(!(t.lanes&n)&&!(s.flags&128))return He=!1,Zp(t,s,n);He=!!(t.flags&131072)}else He=!1,ye&&s.flags&1048576&&iu(s,ri,s.index);switch(s.lanes=0,s.tag){case 2:var a=s.type;Ha(t,s),t=s.pendingProps;var i=sn(s,Oe.current);Zs(s,n),i=so(null,s,a,t,i,n);var r=no();return s.flags|=1,typeof i=="object"&&i!==null&&typeof i.render=="function"&&i.$$typeof===void 0?(s.tag=1,s.memoizedState=null,s.updateQueue=null,Ve(a)?(r=!0,ai(s)):r=!1,s.memoizedState=i.state!==null&&i.state!==void 0?i.state:null,Jl(s),i.updater=Pi,s.stateNode=i,i._reactInternals=s,nl(s,a,t,n),s=rl(null,s,a,!0,r,n)):(s.tag=0,ye&&r&&Wl(s),Le(null,s,i,n),s=s.child),s;case 16:a=s.elementType;e:{switch(Ha(t,s),t=s.pendingProps,i=a._init,a=i(a._payload),s.type=a,i=s.tag=ff(a),t=mt(a,t),i){case 0:s=il(null,s,a,t,n);break e;case 1:s=Cc(null,s,a,t,n);break e;case 11:s=bc(null,s,a,t,n);break e;case 14:s=Nc(null,s,a,mt(a.type,t),n);break e}throw Error(U(306,a,""))}return s;case 0:return a=s.type,i=s.pendingProps,i=s.elementType===a?i:mt(a,i),il(t,s,a,i,n);case 1:return a=s.type,i=s.pendingProps,i=s.elementType===a?i:mt(a,i),Cc(t,s,a,i,n);case 3:e:{if(Lu(s),t===null)throw Error(U(387));a=s.pendingProps,r=s.memoizedState,i=r.element,uu(t,s),ci(s,a,null,n);var l=s.memoizedState;if(a=l.element,r.isDehydrated)if(r={element:a,isDehydrated:!1,cache:l.cache,pendingSuspenseBoundaries:l.pendingSuspenseBoundaries,transitions:l.transitions},s.updateQueue.baseState=r,s.memoizedState=r,s.flags&256){i=ln(Error(U(423)),s),s=_c(t,s,a,n,i);break e}else if(a!==i){i=ln(Error(U(424)),s),s=_c(t,s,a,n,i);break e}else for(Ye=Xt(s.stateNode.containerInfo.firstChild),Ge=s,ye=!0,ft=null,n=cu(s,null,a,n),s.child=n;n;)n.flags=n.flags&-3|4096,n=n.sibling;else{if(nn(),a===i){s=zt(t,s,n);break e}Le(t,s,a,n)}s=s.child}return s;case 5:return hu(s),t===null&&el(s),a=s.type,i=s.pendingProps,r=t!==null?t.memoizedProps:null,l=i.children,Yr(a,i)?l=null:r!==null&&Yr(a,r)&&(s.flags|=32),Ou(t,s),Le(t,s,l,n),s.child;case 6:return t===null&&el(s),null;case 13:return Iu(t,s,n);case 4:return Xl(s,s.stateNode.containerInfo),a=s.pendingProps,t===null?s.child=an(s,null,a,n):Le(t,s,a,n),s.child;case 11:return a=s.type,i=s.pendingProps,i=s.elementType===a?i:mt(a,i),bc(t,s,a,i,n);case 7:return Le(t,s,s.pendingProps,n),s.child;case 8:return Le(t,s,s.pendingProps.children,n),s.child;case 12:return Le(t,s,s.pendingProps.children,n),s.child;case 10:e:{if(a=s.type._context,i=s.pendingProps,r=s.memoizedProps,l=i.value,fe(li,a._currentValue),a._currentValue=l,r!==null)if(yt(r.value,l)){if(r.children===i.children&&!We.current){s=zt(t,s,n);break e}}else for(r=s.child,r!==null&&(r.return=s);r!==null;){var c=r.dependencies;if(c!==null){l=r.child;for(var o=c.firstContext;o!==null;){if(o.context===a){if(r.tag===1){o=Mt(-1,n&-n),o.tag=2;var u=r.updateQueue;if(u!==null){u=u.shared;var p=u.pending;p===null?o.next=o:(o.next=p.next,p.next=o),u.pending=o}}r.lanes|=n,o=r.alternate,o!==null&&(o.lanes|=n),tl(r.return,n,s),c.lanes|=n;break}o=o.next}}else if(r.tag===10)l=r.type===s.type?null:r.child;else if(r.tag===18){if(l=r.return,l===null)throw Error(U(341));l.lanes|=n,c=l.alternate,c!==null&&(c.lanes|=n),tl(l,n,s),l=r.sibling}else l=r.child;if(l!==null)l.return=r;else for(l=r;l!==null;){if(l===s){l=null;break}if(r=l.sibling,r!==null){r.return=l.return,l=r;break}l=l.return}r=l}Le(t,s,i.children,n),s=s.child}return s;case 9:return i=s.type,a=s.pendingProps.children,Zs(s,n),i=ct(i),a=a(i),s.flags|=1,Le(t,s,a,n),s.child;case 14:return a=s.type,i=mt(a,s.pendingProps),i=mt(a.type,i),Nc(t,s,a,i,n);case 15:return $u(t,s,s.type,s.pendingProps,n);case 17:return a=s.type,i=s.pendingProps,i=s.elementType===a?i:mt(a,i),Ha(t,s),s.tag=1,Ve(a)?(t=!0,ai(s)):t=!1,Zs(s,n),Mu(s,a,i),nl(s,a,i,n),rl(null,s,a,!0,t,n);case 19:return Du(t,s,n);case 22:return zu(t,s,n)}throw Error(U(156,s.tag))};function sh(t,s){return Td(t,s)}function pf(t,s,n,a){this.tag=t,this.key=n,this.sibling=this.child=this.return=this.stateNode=this.type=this.elementType=null,this.index=0,this.ref=null,this.pendingProps=s,this.dependencies=this.memoizedState=this.updateQueue=this.memoizedProps=null,this.mode=a,this.subtreeFlags=this.flags=0,this.deletions=null,this.childLanes=this.lanes=0,this.alternate=null}function it(t,s,n,a){return new pf(t,s,n,a)}function po(t){return t=t.prototype,!(!t||!t.isReactComponent)}function ff(t){if(typeof t=="function")return po(t)?1:0;if(t!=null){if(t=t.$$typeof,t===Ml)return 11;if(t===Rl)return 14}return 2}function ss(t,s){var n=t.alternate;return n===null?(n=it(t.tag,s,t.key,t.mode),n.elementType=t.elementType,n.type=t.type,n.stateNode=t.stateNode,n.alternate=t,t.alternate=n):(n.pendingProps=s,n.type=t.type,n.flags=0,n.subtreeFlags=0,n.deletions=null),n.flags=t.flags&14680064,n.childLanes=t.childLanes,n.lanes=t.lanes,n.child=t.child,n.memoizedProps=t.memoizedProps,n.memoizedState=t.memoizedState,n.updateQueue=t.updateQueue,s=t.dependencies,n.dependencies=s===null?null:{lanes:s.lanes,firstContext:s.firstContext},n.sibling=t.sibling,n.index=t.index,n.ref=t.ref,n}function qa(t,s,n,a,i,r){var l=2;if(a=t,typeof t=="function")po(t)&&(l=1);else if(typeof t=="string")l=5;else e:switch(t){case Ls:return vs(n.children,i,r,s);case Fl:l=8,i|=8;break;case Sr:return t=it(12,n,s,i|2),t.elementType=Sr,t.lanes=r,t;case Er:return t=it(13,n,s,i),t.elementType=Er,t.lanes=r,t;case Tr:return t=it(19,n,s,i),t.elementType=Tr,t.lanes=r,t;case hd:return Oi(n,i,r,s);default:if(typeof t=="object"&&t!==null)switch(t.$$typeof){case dd:l=10;break e;case ud:l=9;break e;case Ml:l=11;break e;case Rl:l=14;break e;case Ht:l=16,a=null;break e}throw Error(U(130,t==null?t:typeof t,""))}return s=it(l,n,s,i),s.elementType=t,s.type=a,s.lanes=r,s}function vs(t,s,n,a){return t=it(7,t,a,s),t.lanes=n,t}function Oi(t,s,n,a){return t=it(22,t,a,s),t.elementType=hd,t.lanes=n,t.stateNode={isHidden:!1},t}function jr(t,s,n){return t=it(6,t,null,s),t.lanes=n,t}function vr(t,s,n){return s=it(4,t.children!==null?t.children:[],t.key,s),s.lanes=n,s.stateNode={containerInfo:t.containerInfo,pendingChildren:null,implementation:t.implementation},s}function xf(t,s,n,a,i){this.tag=s,this.containerInfo=t,this.finishedWork=this.pingCache=this.current=this.pendingChildren=null,this.timeoutHandle=-1,this.callbackNode=this.pendingContext=this.context=null,this.callbackPriority=0,this.eventTimes=er(0),this.expirationTimes=er(-1),this.entangledLanes=this.finishedLanes=this.mutableReadLanes=this.expiredLanes=this.pingedLanes=this.suspendedLanes=this.pendingLanes=0,this.entanglements=er(0),this.identifierPrefix=a,this.onRecoverableError=i,this.mutableSourceEagerHydrationData=null}function fo(t,s,n,a,i,r,l,c,o){return t=new xf(t,s,n,c,o),s===1?(s=1,r===!0&&(s|=8)):s=0,r=it(3,null,null,s),t.current=r,r.stateNode=t,r.memoizedState={element:a,isDehydrated:n,cache:null,transitions:null,pendingSuspenseBoundaries:null},Jl(r),t}function gf(t,s,n){var a=3<arguments.length&&arguments[3]!==void 0?arguments[3]:null;return{$$typeof:Os,key:a==null?null:""+a,children:t,containerInfo:s,implementation:n}}function nh(t){if(!t)return as;t=t._reactInternals;e:{if(Ms(t)!==t||t.tag!==1)throw Error(U(170));var s=t;do{switch(s.tag){case 3:s=s.stateNode.context;break e;case 1:if(Ve(s.type)){s=s.stateNode.__reactInternalMemoizedMergedChildContext;break e}}s=s.return}while(s!==null);throw Error(U(171))}if(t.tag===1){var n=t.type;if(Ve(n))return nu(t,n,s)}return s}function ah(t,s,n,a,i,r,l,c,o){return t=fo(n,a,!0,t,i,r,l,c,o),t.context=nh(null),n=t.current,a=Ie(),i=ts(n),r=Mt(a,i),r.callback=s??null,Zt(n,r,i),t.current.lanes=i,ra(t,i,a),qe(t,a),t}function Li(t,s,n,a){var i=s.current,r=Ie(),l=ts(i);return n=nh(n),s.context===null?s.context=n:s.pendingContext=n,s=Mt(r,l),s.payload={element:t},a=a===void 0?null:a,a!==null&&(s.callback=a),t=Zt(i,s,l),t!==null&&(gt(t,i,l,r),Da(t,i,l)),l}function gi(t){if(t=t.current,!t.child)return null;switch(t.child.tag){case 5:return t.child.stateNode;default:return t.child.stateNode}}function zc(t,s){if(t=t.memoizedState,t!==null&&t.dehydrated!==null){var n=t.retryLane;t.retryLane=n!==0&&n<s?n:s}}function xo(t,s){zc(t,s),(t=t.alternate)&&zc(t,s)}function yf(){return null}var ih=typeof reportError=="function"?reportError:function(t){console.error(t)};function go(t){this._internalRoot=t}Ii.prototype.render=go.prototype.render=function(t){var s=this._internalRoot;if(s===null)throw Error(U(409));Li(t,s,null,null)};Ii.prototype.unmount=go.prototype.unmount=function(){var t=this._internalRoot;if(t!==null){this._internalRoot=null;var s=t.containerInfo;_s(function(){Li(null,t,null,null)}),s[Pt]=null}};function Ii(t){this._internalRoot=t}Ii.prototype.unstable_scheduleHydration=function(t){if(t){var s=zd();t={blockedOn:null,target:t,priority:s};for(var n=0;n<Vt.length&&s!==0&&s<Vt[n].priority;n++);Vt.splice(n,0,t),n===0&&Ld(t)}};function yo(t){return!(!t||t.nodeType!==1&&t.nodeType!==9&&t.nodeType!==11)}function Di(t){return!(!t||t.nodeType!==1&&t.nodeType!==9&&t.nodeType!==11&&(t.nodeType!==8||t.nodeValue!==" react-mount-point-unstable "))}function Oc(){}function jf(t,s,n,a,i){if(i){if(typeof a=="function"){var r=a;a=function(){var u=gi(l);r.call(u)}}var l=ah(s,a,t,0,null,!1,!1,"",Oc);return t._reactRootContainer=l,t[Pt]=l.current,Kn(t.nodeType===8?t.parentNode:t),_s(),l}for(;i=t.lastChild;)t.removeChild(i);if(typeof a=="function"){var c=a;a=function(){var u=gi(o);c.call(u)}}var o=fo(t,0,!1,null,null,!1,!1,"",Oc);return t._reactRootContainer=o,t[Pt]=o.current,Kn(t.nodeType===8?t.parentNode:t),_s(function(){Li(s,o,n,a)}),o}function Ui(t,s,n,a,i){var r=n._reactRootContainer;if(r){var l=r;if(typeof i=="function"){var c=i;i=function(){var o=gi(l);c.call(o)}}Li(s,l,t,i)}else l=jf(n,s,t,i,a);return gi(l)}Pd=function(t){switch(t.tag){case 3:var s=t.stateNode;if(s.current.memoizedState.isDehydrated){var n=Sn(s.pendingLanes);n!==0&&(zl(s,n|1),qe(s,Ne()),!(re&6)&&(on=Ne()+500,us()))}break;case 13:_s(function(){var a=$t(t,1);if(a!==null){var i=Ie();gt(a,t,1,i)}}),xo(t,1)}};Ol=function(t){if(t.tag===13){var s=$t(t,134217728);if(s!==null){var n=Ie();gt(s,t,134217728,n)}xo(t,134217728)}};$d=function(t){if(t.tag===13){var s=ts(t),n=$t(t,s);if(n!==null){var a=Ie();gt(n,t,s,a)}xo(t,s)}};zd=function(){return ue};Od=function(t,s){var n=ue;try{return ue=t,s()}finally{ue=n}};Ir=function(t,s,n){switch(s){case"input":if(Mr(t,n),s=n.name,n.type==="radio"&&s!=null){for(n=t;n.parentNode;)n=n.parentNode;for(n=n.querySelectorAll("input[name="+JSON.stringify(""+s)+'][type="radio"]'),s=0;s<n.length;s++){var a=n[s];if(a!==t&&a.form===t.form){var i=Fi(a);if(!i)throw Error(U(90));pd(a),Mr(a,i)}}}break;case"textarea":xd(t,n);break;case"select":s=n.value,s!=null&&Ys(t,!!n.multiple,s,!1)}};bd=uo;Nd=_s;var vf={usingClientEntryPoint:!1,Events:[oa,Bs,Fi,wd,kd,uo]},kn={findFiberByHostInstance:fs,bundleType:0,version:"18.3.1",rendererPackageName:"react-dom"},wf={bundleType:kn.bundleType,version:kn.version,rendererPackageName:kn.rendererPackageName,rendererConfig:kn.rendererConfig,overrideHookState:null,overrideHookStateDeletePath:null,overrideHookStateRenamePath:null,overrideProps:null,overridePropsDeletePath:null,overridePropsRenamePath:null,setErrorHandler:null,setSuspenseHandler:null,scheduleUpdate:null,currentDispatcherRef:Dt.ReactCurrentDispatcher,findHostInstanceByFiber:function(t){return t=Sd(t),t===null?null:t.stateNode},findFiberByHostInstance:kn.findFiberByHostInstance||yf,findHostInstancesForRefresh:null,scheduleRefresh:null,scheduleRoot:null,setRefreshHandler:null,getCurrentFiber:null,reconcilerVersion:"18.3.1-next-f1338f8080-20240426"};if(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__<"u"){var Aa=__REACT_DEVTOOLS_GLOBAL_HOOK__;if(!Aa.isDisabled&&Aa.supportsFiber)try{Si=Aa.inject(wf),bt=Aa}catch{}}et.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=vf;et.createPortal=function(t,s){var n=2<arguments.length&&arguments[2]!==void 0?arguments[2]:null;if(!yo(s))throw Error(U(200));return gf(t,s,null,n)};et.createRoot=function(t,s){if(!yo(t))throw Error(U(299));var n=!1,a="",i=ih;return s!=null&&(s.unstable_strictMode===!0&&(n=!0),s.identifierPrefix!==void 0&&(a=s.identifierPrefix),s.onRecoverableError!==void 0&&(i=s.onRecoverableError)),s=fo(t,1,!1,null,null,n,!1,a,i),t[Pt]=s.current,Kn(t.nodeType===8?t.parentNode:t),new go(s)};et.findDOMNode=function(t){if(t==null)return null;if(t.nodeType===1)return t;var s=t._reactInternals;if(s===void 0)throw typeof t.render=="function"?Error(U(188)):(t=Object.keys(t).join(","),Error(U(268,t)));return t=Sd(s),t=t===null?null:t.stateNode,t};et.flushSync=function(t){return _s(t)};et.hydrate=function(t,s,n){if(!Di(s))throw Error(U(200));return Ui(null,t,s,!0,n)};et.hydrateRoot=function(t,s,n){if(!yo(t))throw Error(U(405));var a=n!=null&&n.hydratedSources||null,i=!1,r="",l=ih;if(n!=null&&(n.unstable_strictMode===!0&&(i=!0),n.identifierPrefix!==void 0&&(r=n.identifierPrefix),n.onRecoverableError!==void 0&&(l=n.onRecoverableError)),s=ah(s,null,t,1,n??null,i,!1,r,l),t[Pt]=s.current,Kn(t),a)for(t=0;t<a.length;t++)n=a[t],i=n._getVersion,i=i(n._source),s.mutableSourceEagerHydrationData==null?s.mutableSourceEagerHydrationData=[n,i]:s.mutableSourceEagerHydrationData.push(n,i);return new Ii(s)};et.render=function(t,s,n){if(!Di(s))throw Error(U(200));return Ui(null,t,s,!1,n)};et.unmountComponentAtNode=function(t){if(!Di(t))throw Error(U(40));return t._reactRootContainer?(_s(function(){Ui(null,null,t,!1,function(){t._reactRootContainer=null,t[Pt]=null})}),!0):!1};et.unstable_batchedUpdates=uo;et.unstable_renderSubtreeIntoContainer=function(t,s,n,a){if(!Di(n))throw Error(U(200));if(t==null||t._reactInternals===void 0)throw Error(U(38));return Ui(t,s,n,!1,a)};et.version="18.3.1-next-f1338f8080-20240426";function rh(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(rh)}catch(t){console.error(t)}}rh(),rd.exports=et;var kf=rd.exports,lh,Lc=kf;lh=Lc.createRoot,Lc.hydrateRoot;/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const bf=t=>t.replace(/([a-z0-9])([A-Z])/g,"$1-$2").toLowerCase(),oh=(...t)=>t.filter((s,n,a)=>!!s&&s.trim()!==""&&a.indexOf(s)===n).join(" ").trim();/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Nf={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"};/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Cf=f.forwardRef(({color:t="currentColor",size:s=24,strokeWidth:n=2,absoluteStrokeWidth:a,className:i="",children:r,iconNode:l,...c},o)=>f.createElement("svg",{ref:o,...Nf,width:s,height:s,stroke:t,strokeWidth:a?Number(n)*24/Number(s):n,className:oh("lucide",i),...c},[...l.map(([u,p])=>f.createElement(u,p)),...Array.isArray(r)?r:[r]]));/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const I=(t,s)=>{const n=f.forwardRef(({className:a,...i},r)=>f.createElement(Cf,{ref:r,iconNode:s,className:oh(`lucide-${bf(t)}`,a),...i}));return n.displayName=`${t}`,n};/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ch=I("Activity",[["path",{d:"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2",key:"169zse"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const _f=I("ArrowDown",[["path",{d:"M12 5v14",key:"s699le"}],["path",{d:"m19 12-7 7-7-7",key:"1idqje"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const dh=I("ArrowRight",[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"m12 5 7 7-7 7",key:"xquz4c"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Sf=I("ArrowUp",[["path",{d:"m5 12 7-7 7 7",key:"hav0vg"}],["path",{d:"M12 19V5",key:"x0mq9r"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const uh=I("BookUser",[["path",{d:"M15 13a3 3 0 1 0-6 0",key:"10j68g"}],["path",{d:"M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20",key:"k3hazp"}],["circle",{cx:"12",cy:"8",r:"2",key:"1822b1"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const jo=I("Bot",[["path",{d:"M12 8V4H8",key:"hb8ula"}],["rect",{width:"16",height:"12",x:"4",y:"8",rx:"2",key:"enze0r"}],["path",{d:"M2 14h2",key:"vft8re"}],["path",{d:"M20 14h2",key:"4cs60a"}],["path",{d:"M15 13v2",key:"1xurst"}],["path",{d:"M9 13v2",key:"rq6x2g"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const vo=I("Briefcase",[["path",{d:"M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16",key:"jecpp"}],["rect",{width:"20",height:"14",x:"2",y:"6",rx:"2",key:"i6l2r4"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Bi=I("Building2",[["path",{d:"M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z",key:"1b4qmf"}],["path",{d:"M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2",key:"i71pzd"}],["path",{d:"M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2",key:"10jefs"}],["path",{d:"M10 6h4",key:"1itunk"}],["path",{d:"M10 10h4",key:"tcdvrf"}],["path",{d:"M10 14h4",key:"kelpxr"}],["path",{d:"M10 18h4",key:"1ulq68"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ef=I("Calculator",[["rect",{width:"16",height:"20",x:"4",y:"2",rx:"2",key:"1nb95v"}],["line",{x1:"8",x2:"16",y1:"6",y2:"6",key:"x4nwl0"}],["line",{x1:"16",x2:"16",y1:"14",y2:"18",key:"wjye3r"}],["path",{d:"M16 10h.01",key:"1m94wz"}],["path",{d:"M12 10h.01",key:"1nrarc"}],["path",{d:"M8 10h.01",key:"19clt8"}],["path",{d:"M12 14h.01",key:"1etili"}],["path",{d:"M8 14h.01",key:"6423bh"}],["path",{d:"M12 18h.01",key:"mhygvu"}],["path",{d:"M8 18h.01",key:"lrp35t"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const yi=I("CalendarClock",[["path",{d:"M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5",key:"1osxxc"}],["path",{d:"M16 2v4",key:"4m81vk"}],["path",{d:"M8 2v4",key:"1cmpym"}],["path",{d:"M3 10h5",key:"r794hk"}],["path",{d:"M17.5 17.5 16 16.3V14",key:"akvzfd"}],["circle",{cx:"16",cy:"16",r:"6",key:"qoo3c4"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Tf=I("CheckCheck",[["path",{d:"M18 6 7 17l-5-5",key:"116fxf"}],["path",{d:"m22 10-7.5 7.5L13 16",key:"ke71qq"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ji=I("Check",[["path",{d:"M20 6 9 17l-5-5",key:"1gmf2c"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Af=I("ChevronDown",[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ff=I("ChevronLeft",[["path",{d:"m15 18-6-6 6-6",key:"1wnfg3"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Mf=I("ChevronRight",[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Rf=I("ChevronUp",[["path",{d:"m18 15-6-6-6 6",key:"153udz"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const is=I("CircleCheck",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Pf=I("CircleDashed",[["path",{d:"M10.1 2.182a10 10 0 0 1 3.8 0",key:"5ilxe3"}],["path",{d:"M13.9 21.818a10 10 0 0 1-3.8 0",key:"11zvb9"}],["path",{d:"M17.609 3.721a10 10 0 0 1 2.69 2.7",key:"1iw5b2"}],["path",{d:"M2.182 13.9a10 10 0 0 1 0-3.8",key:"c0bmvh"}],["path",{d:"M20.279 17.609a10 10 0 0 1-2.7 2.69",key:"1ruxm7"}],["path",{d:"M21.818 10.1a10 10 0 0 1 0 3.8",key:"qkgqxc"}],["path",{d:"M3.721 6.391a10 10 0 0 1 2.7-2.69",key:"1mcia2"}],["path",{d:"M6.391 20.279a10 10 0 0 1-2.69-2.7",key:"1fvljs"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const $f=I("CircleDot",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["circle",{cx:"12",cy:"12",r:"1",key:"41hilf"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const hh=I("CircleHelp",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3",key:"1u773s"}],["path",{d:"M12 17h.01",key:"p32p05"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const da=I("CirclePlay",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["polygon",{points:"10 8 16 12 10 16 10 8",key:"1cimsy"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ss=I("CirclePlus",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M8 12h8",key:"1wcyev"}],["path",{d:"M12 8v8",key:"napkw2"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const zf=I("CircleUserRound",[["path",{d:"M18 20a6 6 0 0 0-12 0",key:"1qehca"}],["circle",{cx:"12",cy:"10",r:"4",key:"1h16sb"}],["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ua=I("CircleX",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m15 9-6 6",key:"1uzhvr"}],["path",{d:"m9 9 6 6",key:"z0biqf"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Of=I("Circle",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Lf=I("ClipboardList",[["rect",{width:"8",height:"4",x:"8",y:"2",rx:"1",ry:"1",key:"tgr4d6"}],["path",{d:"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2",key:"116196"}],["path",{d:"M12 11h4",key:"1jrz19"}],["path",{d:"M12 16h4",key:"n85exb"}],["path",{d:"M8 11h.01",key:"1dfujw"}],["path",{d:"M8 16h.01",key:"18s6g9"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const If=I("Copy",[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2",key:"17jyea"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",key:"zix9uf"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const mh=I("Database",[["ellipse",{cx:"12",cy:"5",rx:"9",ry:"3",key:"msslwz"}],["path",{d:"M3 5V19A9 3 0 0 0 21 19V5",key:"1wlel7"}],["path",{d:"M3 12A9 3 0 0 0 21 12",key:"mv7ke4"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Es=I("Download",[["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["polyline",{points:"7 10 12 15 17 10",key:"2ggqvy"}],["line",{x1:"12",x2:"12",y1:"15",y2:"3",key:"1vk2je"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Df=I("Earth",[["path",{d:"M21.54 15H17a2 2 0 0 0-2 2v4.54",key:"1djwo0"}],["path",{d:"M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17",key:"1tzkfa"}],["path",{d:"M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05",key:"14pb5j"}],["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const _e=I("ExternalLink",[["path",{d:"M15 3h6v6",key:"1q9fwt"}],["path",{d:"M10 14 21 3",key:"gplh6r"}],["path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",key:"a6xqqp"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Uf=I("Eye",[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",key:"1nclc0"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Bf=I("FileDown",[["path",{d:"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",key:"1rqfz7"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M12 18v-6",key:"17g6i2"}],["path",{d:"m9 15 3 3 3-3",key:"1npd3o"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Hf=I("FileJson",[["path",{d:"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",key:"1rqfz7"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M10 12a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1 1 1 0 0 1 1 1v1a1 1 0 0 0 1 1",key:"1oajmo"}],["path",{d:"M14 18a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1 1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1",key:"mpwhp6"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Wf=I("FilePlus2",[["path",{d:"M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4",key:"1pf5j1"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M3 15h6",key:"4e2qda"}],["path",{d:"M6 12v6",key:"1u72j0"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Vf=I("FileSearch",[["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M4.268 21a2 2 0 0 0 1.727 1H18a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v3",key:"ms7g94"}],["path",{d:"m9 18-1.5-1.5",key:"1j6qii"}],["circle",{cx:"5",cy:"14",r:"3",key:"ufru5t"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const qf=I("FileSpreadsheet",[["path",{d:"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",key:"1rqfz7"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M8 13h2",key:"yr2amv"}],["path",{d:"M14 13h2",key:"un5t4a"}],["path",{d:"M8 17h2",key:"2yhykz"}],["path",{d:"M14 17h2",key:"10kma7"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ct=I("FileText",[["path",{d:"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",key:"1rqfz7"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M10 9H8",key:"b1mrlr"}],["path",{d:"M16 13H8",key:"t4e002"}],["path",{d:"M16 17H8",key:"z1uh3a"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Kf=I("FileType2",[["path",{d:"M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4",key:"1pf5j1"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M2 13v-1h6v1",key:"1dh9dg"}],["path",{d:"M5 12v6",key:"150t9c"}],["path",{d:"M4 18h2",key:"1xrofg"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ke=I("FileUp",[["path",{d:"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",key:"1rqfz7"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M12 12v6",key:"3ahymv"}],["path",{d:"m15 15-3-3-3 3",key:"15xj92"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Qf=I("FileWarning",[["path",{d:"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",key:"1rqfz7"}],["path",{d:"M12 9v4",key:"juzpu7"}],["path",{d:"M12 17h.01",key:"p32p05"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ph=I("Flag",[["path",{d:"M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z",key:"i9b6wo"}],["line",{x1:"4",x2:"4",y1:"22",y2:"15",key:"1cm3nv"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const sa=I("FolderOpen",[["path",{d:"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",key:"usdka0"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Yf=I("Gauge",[["path",{d:"m12 14 4-4",key:"9kzdfg"}],["path",{d:"M3.34 19a10 10 0 1 1 17.32 0",key:"19p75a"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const rs=I("Globe",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20",key:"13o1zl"}],["path",{d:"M2 12h20",key:"9i4pu4"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ic=I("HardDriveDownload",[["path",{d:"M12 2v8",key:"1q4o3n"}],["path",{d:"m16 6-4 4-4-4",key:"6wukr"}],["rect",{width:"20",height:"8",x:"2",y:"14",rx:"2",key:"w68u3i"}],["path",{d:"M6 18h.01",key:"uhywen"}],["path",{d:"M10 18h.01",key:"h775k"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Gf=I("Hourglass",[["path",{d:"M5 22h14",key:"ehvnwv"}],["path",{d:"M5 2h14",key:"pdyrp9"}],["path",{d:"M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22",key:"1d314k"}],["path",{d:"M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2",key:"1vvvr6"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const vi=I("Inbox",[["polyline",{points:"22 12 16 12 14 15 10 15 8 12 2 12",key:"o97t9d"}],["path",{d:"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",key:"oot6mr"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Jf=I("Info",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 16v-4",key:"1dtifu"}],["path",{d:"M12 8h.01",key:"e9boi3"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const cn=I("KeyRound",[["path",{d:"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z",key:"1s6t7t"}],["circle",{cx:"16.5",cy:"7.5",r:".5",fill:"currentColor",key:"w0ekpg"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Xf=I("Keyboard",[["path",{d:"M10 8h.01",key:"1r9ogq"}],["path",{d:"M12 12h.01",key:"1mp3jc"}],["path",{d:"M14 8h.01",key:"1primd"}],["path",{d:"M16 12h.01",key:"1l6xoz"}],["path",{d:"M18 8h.01",key:"emo2bl"}],["path",{d:"M6 8h.01",key:"x9i8wu"}],["path",{d:"M7 16h10",key:"wp8him"}],["path",{d:"M8 12h.01",key:"czm47f"}],["rect",{width:"20",height:"16",x:"2",y:"4",rx:"2",key:"18n3k1"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Hi=I("Landmark",[["line",{x1:"3",x2:"21",y1:"22",y2:"22",key:"j8o0r"}],["line",{x1:"6",x2:"6",y1:"18",y2:"11",key:"10tf0k"}],["line",{x1:"10",x2:"10",y1:"18",y2:"11",key:"54lgf6"}],["line",{x1:"14",x2:"14",y1:"18",y2:"11",key:"380y"}],["line",{x1:"18",x2:"18",y1:"18",y2:"11",key:"1kevvc"}],["polygon",{points:"12 2 20 7 4 7",key:"jkujk7"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Zf=I("LayoutDashboard",[["rect",{width:"7",height:"9",x:"3",y:"3",rx:"1",key:"10lvy0"}],["rect",{width:"7",height:"5",x:"14",y:"3",rx:"1",key:"16une8"}],["rect",{width:"7",height:"9",x:"14",y:"12",rx:"1",key:"1hutg5"}],["rect",{width:"7",height:"5",x:"3",y:"16",rx:"1",key:"ldoo1y"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const wi=I("Link2",[["path",{d:"M9 17H7A5 5 0 0 1 7 7h2",key:"8i5ue5"}],["path",{d:"M15 7h2a5 5 0 1 1 0 10h-2",key:"1b9ql8"}],["line",{x1:"8",x2:"16",y1:"12",y2:"12",key:"1jonct"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const yl=I("ListChecks",[["path",{d:"m3 17 2 2 4-4",key:"1jhpwq"}],["path",{d:"m3 7 2 2 4-4",key:"1obspn"}],["path",{d:"M13 6h8",key:"15sg57"}],["path",{d:"M13 12h8",key:"h98zly"}],["path",{d:"M13 18h8",key:"oe0vm4"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const wo=I("ListTodo",[["rect",{x:"3",y:"5",width:"6",height:"6",rx:"1",key:"1defrl"}],["path",{d:"m3 17 2 2 4-4",key:"1jhpwq"}],["path",{d:"M13 6h8",key:"15sg57"}],["path",{d:"M13 12h8",key:"h98zly"}],["path",{d:"M13 18h8",key:"oe0vm4"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ex=I("LoaderCircle",[["path",{d:"M21 12a9 9 0 1 1-6.219-8.56",key:"13zald"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const tx=I("LockOpen",[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2",key:"1w4ew1"}],["path",{d:"M7 11V7a5 5 0 0 1 9.9-1",key:"1mm8w8"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const fh=I("Lock",[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2",key:"1w4ew1"}],["path",{d:"M7 11V7a5 5 0 0 1 10 0v4",key:"fwvmzm"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const sx=I("LogOut",[["path",{d:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4",key:"1uf3rs"}],["polyline",{points:"16 17 21 12 16 7",key:"1gabdz"}],["line",{x1:"21",x2:"9",y1:"12",y2:"12",key:"1uyos4"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const nx=I("Merge",[["path",{d:"m8 6 4-4 4 4",key:"ybng9g"}],["path",{d:"M12 2v10.3a4 4 0 0 1-1.172 2.872L4 22",key:"1hyw0i"}],["path",{d:"m20 22-5-5",key:"1m27yz"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ax=I("Moon",[["path",{d:"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z",key:"a7tn18"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ix=I("Network",[["rect",{x:"16",y:"16",width:"6",height:"6",rx:"1",key:"4q2zg0"}],["rect",{x:"2",y:"16",width:"6",height:"6",rx:"1",key:"8cvhb9"}],["rect",{x:"9",y:"2",width:"6",height:"6",rx:"1",key:"1egb70"}],["path",{d:"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3",key:"1jsf9p"}],["path",{d:"M12 12V8",key:"2874zd"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const xh=I("Newspaper",[["path",{d:"M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2",key:"7pis2x"}],["path",{d:"M18 14h-8",key:"sponae"}],["path",{d:"M15 18h-5",key:"95g1m2"}],["path",{d:"M10 6h8v4h-8V6Z",key:"smlsk5"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const rx=I("PanelLeftClose",[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M9 3v18",key:"fh3hqa"}],["path",{d:"m16 15-3-3 3-3",key:"14y99z"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const gh=I("PanelLeftOpen",[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M9 3v18",key:"fh3hqa"}],["path",{d:"m14 9 3 3-3 3",key:"8010ee"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const na=I("Pencil",[["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",key:"1a8usu"}],["path",{d:"m15 5 4 4",key:"1mk7zo"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const aa=I("Plus",[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"M12 5v14",key:"s699le"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const lx=I("Power",[["path",{d:"M12 2v10",key:"mnfbl"}],["path",{d:"M18.4 6.6a9 9 0 1 1-12.77.04",key:"obofu9"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const jt=I("RefreshCw",[["path",{d:"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8",key:"v9h5vc"}],["path",{d:"M21 3v5h-5",key:"1q7to0"}],["path",{d:"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16",key:"3uifl3"}],["path",{d:"M8 16H3v5",key:"1cv678"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ox=I("RotateCcw",[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Wi=I("Save",[["path",{d:"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",key:"1c8476"}],["path",{d:"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7",key:"1ydtos"}],["path",{d:"M7 3v4a1 1 0 0 0 1 1h7",key:"t51u73"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const yh=I("Scale",[["path",{d:"m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z",key:"7g6ntu"}],["path",{d:"m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z",key:"ijws7r"}],["path",{d:"M7 21h10",key:"1b0cd5"}],["path",{d:"M12 3v18",key:"108xh3"}],["path",{d:"M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2",key:"3gwbw2"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const cx=I("Scissors",[["circle",{cx:"6",cy:"6",r:"3",key:"1lh9wr"}],["path",{d:"M8.12 8.12 12 12",key:"1alkpv"}],["path",{d:"M20 4 8.12 15.88",key:"xgtan2"}],["circle",{cx:"6",cy:"18",r:"3",key:"fqmcym"}],["path",{d:"M14.8 14.8 20 20",key:"ptml3r"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const jh=I("ScrollText",[["path",{d:"M15 12h-5",key:"r7krc0"}],["path",{d:"M15 8h-5",key:"1khuty"}],["path",{d:"M19 17V5a2 2 0 0 0-2-2H4",key:"zz82l3"}],["path",{d:"M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3",key:"1ph1d7"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ot=I("Search",[["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}],["path",{d:"m21 21-4.3-4.3",key:"1qie3q"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const dx=I("Send",[["path",{d:"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",key:"1ffxy3"}],["path",{d:"m21.854 2.147-10.94 10.939",key:"12cjpa"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const vh=I("Settings",[["path",{d:"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z",key:"1qme2f"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Lt=I("ShieldAlert",[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"M12 8v4",key:"1got3b"}],["path",{d:"M12 16h.01",key:"1drbdi"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Xe=I("ShieldCheck",[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ux=I("ShieldOff",[["path",{d:"m2 2 20 20",key:"1ooewy"}],["path",{d:"M5 5a1 1 0 0 0-1 1v7c0 5 3.5 7.5 7.67 8.94a1 1 0 0 0 .67.01c2.35-.82 4.48-1.97 5.9-3.71",key:"1jlk70"}],["path",{d:"M9.309 3.652A12.252 12.252 0 0 0 11.24 2.28a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1v7a9.784 9.784 0 0 1-.08 1.264",key:"18rp1v"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const hx=I("ShieldX",[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"m14.5 9.5-5 5",key:"17q4r4"}],["path",{d:"m9.5 9.5 5 5",key:"18nt4w"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const mx=I("Shield",[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const px=I("Sparkles",[["path",{d:"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z",key:"4pj2yx"}],["path",{d:"M20 3v4",key:"1olli1"}],["path",{d:"M22 5h-4",key:"1gvqau"}],["path",{d:"M4 17v2",key:"vumght"}],["path",{d:"M5 18H3",key:"zchphs"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const fx=I("SquareCheckBig",[["path",{d:"M21 10.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12.5",key:"1uzm8b"}],["path",{d:"m9 11 3 3L22 4",key:"1pflzl"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ko=I("Stethoscope",[["path",{d:"M11 2v2",key:"1539x4"}],["path",{d:"M5 2v2",key:"1yf1q8"}],["path",{d:"M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1",key:"rb5t3r"}],["path",{d:"M8 15a6 6 0 0 0 12 0v-3",key:"x18d4x"}],["circle",{cx:"20",cy:"10",r:"2",key:"ts1r5v"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const xx=I("Sun",[["circle",{cx:"12",cy:"12",r:"4",key:"4exip2"}],["path",{d:"M12 2v2",key:"tus03m"}],["path",{d:"M12 20v2",key:"1lh1kg"}],["path",{d:"m4.93 4.93 1.41 1.41",key:"149t6j"}],["path",{d:"m17.66 17.66 1.41 1.41",key:"ptbguv"}],["path",{d:"M2 12h2",key:"1t8f8n"}],["path",{d:"M20 12h2",key:"1q8mjw"}],["path",{d:"m6.34 17.66-1.41 1.41",key:"1m8zz5"}],["path",{d:"m19.07 4.93-1.41 1.41",key:"1shlcs"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const gx=I("Timer",[["line",{x1:"10",x2:"14",y1:"2",y2:"2",key:"14vaq8"}],["line",{x1:"12",x2:"15",y1:"14",y2:"11",key:"17fdiu"}],["circle",{cx:"12",cy:"14",r:"8",key:"1e1u0o"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const lt=I("Trash2",[["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6",key:"4alrt4"}],["path",{d:"M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2",key:"v07s0e"}],["line",{x1:"10",x2:"10",y1:"11",y2:"17",key:"1uufr5"}],["line",{x1:"14",x2:"14",y1:"11",y2:"17",key:"xtxkd"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ts=I("TriangleAlert",[["path",{d:"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",key:"wmoenq"}],["path",{d:"M12 9v4",key:"juzpu7"}],["path",{d:"M12 17h.01",key:"p32p05"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const mn=I("Upload",[["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["polyline",{points:"17 8 12 3 7 8",key:"t8dd8p"}],["line",{x1:"12",x2:"12",y1:"3",y2:"15",key:"widbto"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const jl=I("UserCheck",[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}],["polyline",{points:"16 11 18 13 22 9",key:"1pwet4"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const wh=I("UserCog",[["circle",{cx:"18",cy:"15",r:"3",key:"gjjjvw"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}],["path",{d:"M10 15H6a4 4 0 0 0-4 4v2",key:"1nfge6"}],["path",{d:"m21.7 16.4-.9-.3",key:"12j9ji"}],["path",{d:"m15.2 13.9-.9-.3",key:"1fdjdi"}],["path",{d:"m16.6 18.7.3-.9",key:"heedtr"}],["path",{d:"m19.1 12.2.3-.9",key:"1af3ki"}],["path",{d:"m19.6 18.7-.4-1",key:"1x9vze"}],["path",{d:"m16.8 12.3-.4-1",key:"vqeiwj"}],["path",{d:"m14.3 16.6 1-.4",key:"1qlj63"}],["path",{d:"m20.7 13.8 1-.4",key:"1v5t8k"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Vi=I("UserPlus",[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}],["line",{x1:"19",x2:"19",y1:"8",y2:"14",key:"1bvyxn"}],["line",{x1:"22",x2:"16",y1:"11",y2:"11",key:"1shjgl"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ws=I("UserSearch",[["circle",{cx:"10",cy:"7",r:"4",key:"e45bow"}],["path",{d:"M10.3 15H7a4 4 0 0 0-4 4v2",key:"3bnktk"}],["circle",{cx:"17",cy:"17",r:"3",key:"18b49y"}],["path",{d:"m21 21-1.9-1.9",key:"1g2n9r"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const kh=I("User",[["path",{d:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2",key:"975kel"}],["circle",{cx:"12",cy:"7",r:"4",key:"17ys0d"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const qi=I("Users",[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["path",{d:"M16 3.13a4 4 0 0 1 0 7.75",key:"1da9ce"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const vl=I("X",[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const yx=I("ZoomIn",[["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}],["line",{x1:"21",x2:"16.65",y1:"21",y2:"16.65",key:"13gj7c"}],["line",{x1:"11",x2:"11",y1:"8",y2:"14",key:"1vmskp"}],["line",{x1:"8",x2:"14",y1:"11",y2:"11",key:"durymu"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const jx=I("ZoomOut",[["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}],["line",{x1:"21",x2:"16.65",y1:"21",y2:"16.65",key:"13gj7c"}],["line",{x1:"8",x2:"14",y1:"11",y2:"11",key:"durymu"}]]);
const __loaded={react:f,"react/jsx-runtime":e,"react-dom/client":kf,"lucide-react":{Activity:ch,Briefcase:vo,Building2:Bi,ChevronLeft:Ff,ChevronRight:Mf,ClipboardList:Lf,Database:mh,FileSearch:Vf,FileText:Ct,FolderOpen:sa,Gauge:Yf,Globe:rs,Flag:ph,Inbox:vi,KeyRound:cn,Landmark:Hi,Power:lx,ListTodo:wo,BookUser:uh,UserCog:wh,PanelLeftClose:rx,PanelLeftOpen:gh,LayoutDashboard:Zf,Moon:ax,Newspaper:xh,PlusCircle:Ss,ScrollText:jh,Settings:vh,Shield:mx,ShieldAlert:Lt,Stethoscope:ko,Sun:xx,Upload:mn,UserSearch:ws,Users:qi,Scale:yh,Search:Ot,Network:ix,LogOut:sx,ShieldCheck:Xe,UserCircle2:zf,Globe2:Df,Lock:fh,Send:dx,Bot:jo,Check:ji,Download:Es,HardDriveDownload:Ic,RefreshCw:jt,ArrowRight:dh,CalendarClock:yi,CheckSquare:fx,ListChecks:yl,Pencil:na,Trash2:lt,CheckCircle2:is,ExternalLink:_e,FileUp:Ke,HelpCircle:hh,PlayCircle:da,XCircle:ua,AlertTriangle:Ts,CircleDashed:Pf,Hourglass:Gf,UserCheck:jl,FilePlus2:Wf,Calculator:Ef,Copy:If,ChevronDown:Af,ChevronUp:Rf,Keyboard:Xf,Link2:wi,Merge:nx,Plus:aa,Scissors:cx,Sparkles:px,ZoomIn:yx,ZoomOut:jx,Timer:gx,UserPlus:Vi,User:kh,X:vl,CheckCheck:Tf,Save:Wi,Eye:Uf,FileWarning:Qf,ShieldX:hx,FileJson:Hf,FileSpreadsheet:qf,FileType2:Kf,FileDown:Bf,RotateCcw:ox,LockOpen:tx,ShieldOff:ux,ArrowDown:_f,ArrowUp:Sf,Circle:Of,CircleDot:$f,Info:Jf,Loader2:ex}};
const __files={"App":function(require,exports,module){
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClipboardList = exports.logoVersion = exports.useApp = exports.go = void 0;
exports.default = App;
exports.NeedCase = NeedCase;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const lucide_react_1 = require("lucide-react");
Object.defineProperty(exports, "ClipboardList", { enumerable: true, get: function () { return lucide_react_1.ClipboardList; } });
const api_1 = require("api");
const auth_1 = require("auth");
const disclosure_1 = require("disclosure");
const Users_1 = __importDefault(require("pages/Users"));
const QuickSearch_1 = __importDefault(require("pages/QuickSearch"));
const UboCheck_1 = __importDefault(require("pages/UboCheck"));
const MyWork_1 = __importDefault(require("pages/MyWork"));
const ui_1 = require("ui");
const Dashboard_1 = __importDefault(require("pages/Dashboard"));
const NewInvestigation_1 = __importDefault(require("pages/NewInvestigation"));
const Cases_1 = require("pages/Cases");
const ReportAnalysis_1 = __importDefault(require("pages/ReportAnalysis"));
const MatchCenter_1 = __importDefault(require("pages/MatchCenter"));
const Sanctions_1 = __importDefault(require("pages/Sanctions"));
const Research_1 = __importDefault(require("pages/Research"));
const Evidence_1 = __importDefault(require("pages/Evidence"));
const CriteriaCheck_1 = __importDefault(require("pages/CriteriaCheck"));
const Operations_1 = require("pages/Operations");
const Reports_1 = __importDefault(require("pages/Reports"));
const Admin_1 = require("pages/Admin");
const News_1 = require("pages/News");
const Fatf_1 = __importDefault(require("pages/Fatf"));
function parseRoute() {
    const h = window.location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const [page, id] = path.split('/');
    return { page: page || 'work', id: id ? Number(id) : undefined, query: new URLSearchParams(qs || '') };
}
const go = (path) => { window.location.hash = '#/' + path.replace(/^\//, ''); };
exports.go = go;
const AppCtx = (0, react_1.createContext)(null);
const useApp = () => (0, react_1.useContext)(AppCtx);
exports.useApp = useApp;
// The menu follows the analyst's day: my work → customers and cases → the open case → regulatory change → oversight → admin.
// Case tools appear only when a case is open, under that case's reference.
const NAV = [
    { group: 'MY WORK', items: [
            { key: 'work', label: 'My work', icon: lucide_react_1.ListTodo },
            { key: 'dashboard', label: 'Overview', icon: lucide_react_1.LayoutDashboard },
        ] },
    { group: 'CUSTOMERS & CASES', items: [
            { key: 'new', label: 'New case', icon: lucide_react_1.PlusCircle },
            { key: 'cases', label: 'Cases', icon: lucide_react_1.FolderOpen },
            { key: 'customers', label: 'Customers', icon: lucide_react_1.BookUser },
            { key: 'ubo', label: 'UBO Check', icon: lucide_react_1.Network },
            { key: 'quicksearch', label: 'Quick Search (manual)', icon: lucide_react_1.Search },
        ] },
    { group: 'CASE', caseTools: true, items: [
            { key: 'case', label: 'Case overview', icon: lucide_react_1.Briefcase, needsCase: true },
            { key: 'analysis', label: 'Screening reports', icon: lucide_react_1.Upload, needsCase: true },
            { key: 'match', label: 'Match review', icon: lucide_react_1.UserSearch, needsCase: true },
            { key: 'sanctions', label: 'Sanctions screening', icon: lucide_react_1.ShieldAlert, needsCase: true },
            { key: 'pep', label: 'PEP & RCA research', icon: lucide_react_1.Scale, needsCase: true },
            { key: 'adverse', label: 'Adverse media', icon: lucide_react_1.Newspaper, needsCase: true },
            { key: 'corporate', label: 'Corporate intelligence', icon: lucide_react_1.Building2, needsCase: true },
            { key: 'criteria', label: 'Client criteria check', icon: lucide_react_1.ClipboardList, needsCase: true },
            { key: 'evidence', label: 'Evidence & sources', icon: lucide_react_1.FileSearch, needsCase: true },
        ] },
    { group: 'REGULATORY CHANGE', items: [
            { key: 'ofac', label: 'OFAC sanctions news', icon: lucide_react_1.Inbox },
            { key: 'regulators', label: 'Regulators news', icon: lucide_react_1.Landmark },
            { key: 'fatf', label: 'FATF Monitoring', icon: lucide_react_1.Flag },
            { key: 'sources', label: 'Source catalogue', icon: lucide_react_1.Globe },
        ] },
    { group: 'OVERSIGHT', items: [
            { key: 'casemgmt', label: 'Case management', icon: lucide_react_1.Users },
            { key: 'reports', label: 'Reports', icon: lucide_react_1.FileText },
            { key: 'bulk', label: 'Bulk screening', icon: lucide_react_1.Database },
            { key: 'monitoring', label: 'Ongoing monitoring', icon: lucide_react_1.Activity },
            { key: 'audit', label: 'Audit trail', icon: lucide_react_1.ScrollText, role: 'Reviewer' },
        ] },
    { group: 'ADMINISTRATION', role: 'Admin', items: [
            { key: 'users', label: 'Users & access', icon: lucide_react_1.UserCog, web: true },
            { key: 'api', label: 'API management', icon: lucide_react_1.KeyRound },
            { key: 'settings', label: 'Application settings', icon: lucide_react_1.Settings },
            { key: 'security', label: 'Security & review policy', icon: lucide_react_1.Shield },
            { key: 'diagnostics', label: 'Diagnostics', icon: lucide_react_1.Stethoscope },
        ] },
];
const SIMPLE_NAV = [
    { group: 'WORKSPACE', items: [NAV[0].items[0], ...NAV[1].items.slice(0, 3)] },
    { ...NAV[2], items: NAV[2].items.slice(0, 3) },
    { group: 'RESOURCES', items: [NAV[4].items[1], { key: 'updates', label: 'Regulatory news', icon: lucide_react_1.Inbox }, { key: 'tools', label: 'All tools', icon: lucide_react_1.LayoutDashboard }] },
];
function Tools() {
    const { activeCase } = (0, exports.useApp)();
    const { auth } = (0, auth_1.useAuth)();
    const [query, search] = (0, react_1.useState)('');
    const groups = NAV.filter(g => (0, auth_1.roleAtLeast)(auth.user, g.role || 'Analyst')).map(g => ({ ...g, items: g.items.filter(i => (0, auth_1.roleAtLeast)(auth.user, i.role || 'Analyst') && (!i.web || api_1.MODE === 'web') &&
            (i.label + ' ' + i.key + ' ' + g.group).toLowerCase().includes(query.trim().toLowerCase())) })).filter(g => g.items.length);
    return (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsx)("h1", { children: "All tools" }), (0, jsx_runtime_1.jsx)("p", { className: "muted", children: "Case tools use the customer selected above. Switch cases before starting a check." }), (0, jsx_runtime_1.jsx)("input", { type: "search", className: "input", placeholder: "Find a tool or setting", "aria-label": "Find a tool", value: query, onChange: e => search(e.target.value) }), !groups.length && (0, jsx_runtime_1.jsx)("p", { children: "No tools found. Try a shorter name." }), (0, jsx_runtime_1.jsx)("div", { className: "tools-grid", children: groups.map(g => (0, jsx_runtime_1.jsxs)("section", { className: "card card-pad", children: [(0, jsx_runtime_1.jsx)("h3", { className: "eyebrow", children: g.group }), g.items.map(i => (0, jsx_runtime_1.jsxs)("button", { className: "tool-link", onClick: () => (0, exports.go)(i.needsCase && activeCase ? i.key + '/' + activeCase : i.key), children: [(0, jsx_runtime_1.jsx)(i.icon, { size: 17 }), i.label, (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsx)(lucide_react_1.ChevronRight, { size: 14 })] }, i.key))] }, g.group)) })] });
}
exports.logoVersion = Date.now();
function Sidebar({ route, collapsed, setCollapsed, pending, logo, newsCount, workCount }) {
    const { activeCase, cases, meta } = (0, exports.useApp)();
    const active = cases.find(x => x.id === activeCase);
    const menu = meta?.settings?.simple_mode === false ? [...NAV, { group: '', items: [SIMPLE_NAV[2].items[2]] }] : SIMPLE_NAV;
    const { auth } = (0, auth_1.useAuth)();
    const visible = menu.filter(g => (0, auth_1.roleAtLeast)(auth.user, g.role || 'Analyst') && (!g.caseTools || active))
        .map(g => ({ ...g, items: g.items.filter(it => (0, auth_1.roleAtLeast)(auth.user, it.role || 'Analyst') && (!it.web || api_1.MODE === 'web')) }));
    const [small, setSmall] = (0, react_1.useState)(() => window.matchMedia('(max-width: 1100px)').matches);
    (0, react_1.useEffect)(() => { const m = window.matchMedia('(max-width: 1100px)'); const h = () => setSmall(m.matches); m.addEventListener('change', h); return () => m.removeEventListener('change', h); }, []);
    collapsed = collapsed && !small; // on tablets the menu slides in at full width
    return (0, jsx_runtime_1.jsxs)("aside", { className: (0, ui_1.cx)('sidebar', collapsed && 'collapsed'), "aria-label": "Main navigation", children: [(0, jsx_runtime_1.jsxs)("div", { className: "brand", children: [logo && !collapsed ? (0, jsx_runtime_1.jsx)("span", { className: "logo-pill", children: (0, jsx_runtime_1.jsx)("img", { src: `/logo.png?v=${exports.logoVersion}`, alt: "XM" }) }) : (0, jsx_runtime_1.jsx)("div", { className: "brand-mark", "aria-hidden": true, children: (0, jsx_runtime_1.jsx)(lucide_react_1.Shield, { size: 21 }) }), !collapsed && (0, jsx_runtime_1.jsxs)("div", { className: "brand-text", children: [(0, jsx_runtime_1.jsx)("b", { children: "AML Intelligence" }), (0, jsx_runtime_1.jsx)("small", { children: "Screening workspace" })] })] }), (0, jsx_runtime_1.jsx)("button", { className: "sidebar-toggle", onClick: () => setCollapsed(!collapsed), "aria-label": collapsed ? 'Expand menu' : 'Collapse menu', title: collapsed ? 'Show menu labels' : 'Hide menu labels', children: collapsed ? (0, jsx_runtime_1.jsx)(lucide_react_1.PanelLeftOpen, { size: 18 }) : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(lucide_react_1.PanelLeftClose, { size: 18 }), (0, jsx_runtime_1.jsx)("span", { children: "Collapse menu" })] }) }), (0, jsx_runtime_1.jsx)("nav", { className: "nav", children: visible.map(g => (0, jsx_runtime_1.jsxs)("div", { className: g.caseTools ? 'nav-case' : undefined, children: [(0, jsx_runtime_1.jsx)("div", { className: "nav-group", title: g.caseTools ? active?.profile.full_name : undefined, children: g.caseTools ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["CASE ", active?.ref] }) : g.group }), g.items.map(it => {
                            const Icon = it.icon;
                            const target = it.needsCase && activeCase ? `${it.key}/${activeCase}` : it.key;
                            return (0, jsx_runtime_1.jsxs)("button", { className: (0, ui_1.cx)('nav-item', route.page === it.key && 'active'), onClick: () => (0, exports.go)(target), title: collapsed ? it.label : undefined, children: [(0, jsx_runtime_1.jsx)(Icon, { size: 17 }), (0, jsx_runtime_1.jsx)("span", { children: it.label }), it.key === 'work' && workCount > 0 && (0, jsx_runtime_1.jsx)("em", { className: "count", title: "Items waiting for you or past their target", children: workCount }), it.key === 'match' && pending > 0 && (0, jsx_runtime_1.jsx)("em", { className: "count", children: pending }), (it.key === 'ofac' || it.key === 'regulators' || it.key === 'updates') && newsCount[it.key] > 0 && (0, jsx_runtime_1.jsx)("em", { className: "count", title: "New since your last review", children: newsCount[it.key] })] }, it.key);
                        })] }, g.group)) }), !collapsed && (0, jsx_runtime_1.jsx)("div", { className: "sidebar-foot row nowrap", children: (0, jsx_runtime_1.jsxs)("span", { children: ["Case review \u00B7 ", meta.version] }) })] });
}
function CaseSwitcher() {
    const { cases, activeCase, setActiveCase, route } = (0, exports.useApp)();
    const c = cases.find(x => x.id === activeCase);
    const [open, setOpen] = (0, react_1.useState)(false);
    const menu = react_1.default.useRef(null);
    (0, react_1.useEffect)(() => {
        const outside = (e) => { if (!menu.current?.contains(e.target))
            setOpen(false); };
        document.addEventListener('pointerdown', outside);
        return () => document.removeEventListener('pointerdown', outside);
    }, []);
    return (0, jsx_runtime_1.jsxs)("div", { ref: menu, onKeyDown: e => { if (e.key === 'Escape')
            setOpen(false); }, style: { minWidth: 0, position: 'relative' }, children: [(0, jsx_runtime_1.jsxs)("button", { className: "case-pill", onClick: () => setOpen(!open), "aria-expanded": open, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Briefcase, { size: 15 }), c ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("span", { className: "mono", children: c.ref }), (0, jsx_runtime_1.jsx)("b", { children: c.profile.full_name }), c.is_demo && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "DEMO" })] }) : (0, jsx_runtime_1.jsx)("span", { className: "muted", children: "No active case \u2014 select one" })] }), open && (0, jsx_runtime_1.jsxs)("div", { className: "card", style: { position: 'absolute', top: 40, left: 0, width: 'min(440px, 78vw)', maxHeight: 420, overflow: 'auto', zIndex: 40 }, children: [cases.length === 0 && (0, jsx_runtime_1.jsx)("div", { className: "card-pad muted", children: "No cases yet." }), cases.map(x => (0, jsx_runtime_1.jsxs)("button", { style: { display: "block", width: "100%", textAlign: "left" }, className: "cand", onClick: () => {
                            setActiveCase(x.id);
                            setOpen(false);
                            const NEEDS = ['analysis', 'match', 'sanctions', 'pep', 'adverse', 'corporate', 'evidence', 'case', 'criteria'];
                            if (!NEEDS.includes(route.page))
                                (0, exports.go)("case/" + x.id);
                            else
                                (0, exports.go)(`${route.page}/${x.id}`);
                        }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "name", children: [(0, jsx_runtime_1.jsx)("span", { className: "mono small", children: x.ref }), " ", x.profile.full_name, " ", x.is_demo && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "DEMO" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "small muted", children: [x.status, " \u00B7 ", x.candidate_count, " candidate(s) \u00B7 ", x.subject_type] })] }, x.id))] })] });
}
function AppInner() {
    const [route, setRoute] = (0, react_1.useState)(parseRoute());
    const [meta, setMeta] = (0, react_1.useState)(null);
    const [cases, setCases] = (0, react_1.useState)([]);
    const [error, setError] = (0, react_1.useState)('');
    const [collapsed, setCollapsed] = (0, react_1.useState)(localStorage.getItem('sidebar-user-choice') === '1' && localStorage.getItem('sidebar') === '1');
    const [activeCase, setActive] = (0, react_1.useState)(Number(localStorage.getItem('activeCase')) || null);
    const [caseError, caseFailure] = (0, react_1.useState)('');
    const [disconnected, setDisconnected] = (0, react_1.useState)(false);
    const [retry, retryConnection] = (0, react_1.useState)(0);
    const request = react_1.default.useRef(0);
    const [newsCount, setNewsCount] = (0, react_1.useState)({});
    const [serverVersion, setServerVersion] = (0, react_1.useState)('');
    const [theme, setTheme] = (0, react_1.useState)(localStorage.getItem('theme') || 'light');
    const [navOpen, setNavOpen] = (0, react_1.useState)(false);
    (0, react_1.useEffect)(() => { setNavOpen(false); }, [route.page]);
    const reloadMeta = (0, react_1.useCallback)(async () => { try {
        exports.logoVersion = Date.now();
        setMeta(await api_1.api.get('/meta'));
        setError("");
    }
    catch (e) {
        setError(e.message);
    } }, []);
    // The official logo is fetched in the background at first start; refresh once it has arrived.
    (0, react_1.useEffect)(() => { if (meta && !meta.settings.logo && meta.settings.auto_official_logo) {
        const t = setTimeout(reloadMeta, 6000);
        return () => clearTimeout(t);
    } }, [meta, reloadMeta]);
    const reloadCases = (0, react_1.useCallback)(async () => {
        const n = ++request.current;
        try {
            const cs = await api_1.api.get('/cases');
            if (n === request.current) {
                setCases(cs);
                caseFailure('');
            }
        }
        catch (e) {
            if (n === request.current)
                caseFailure(e.message);
        }
    }, []);
    (0, react_1.useEffect)(() => { reloadMeta(); }, [reloadMeta]);
    // Chromium can pass a new app window to another browser process. The live
    // window owns this authenticated connection, independent of the launcher PID.
    (0, react_1.useEffect)(() => {
        if (api_1.MODE !== 'desktop' || !meta?.desktop_presence || !api_1.TOKEN)
            return;
        let disposed = false, pending = false, failed = false;
        let later;
        const controller = new AbortController();
        async function connect() {
            if (disposed || pending)
                return;
            pending = true;
            try {
                const r = await fetch('/api/desktop/window', { headers: { 'X-AML-Token': api_1.TOKEN }, signal: controller.signal, cache: 'no-store' });
                if (!r.ok || !r.body)
                    throw new Error();
                const reader = r.body.getReader();
                while (!disposed) {
                    const part = await reader.read();
                    if (part.done)
                        break;
                    if (disposed)
                        break;
                    setDisconnected(false);
                    if (failed) {
                        failed = false;
                        void reloadCases();
                    }
                }
            }
            catch { /* A new read will be attempted. Never replay a form submission here. */ }
            finally {
                pending = false;
                if (!disposed) {
                    failed = true;
                    setDisconnected(true);
                    later = window.setTimeout(connect, 2500);
                }
            }
        }
        void connect();
        return () => { disposed = true; controller.abort(); window.clearTimeout(later); };
    }, [meta?.desktop_presence, retry, reloadCases]);
    (0, react_1.useEffect)(() => {
        const upd = async () => { try {
            const n = await api_1.api.get('/news/overview');
            setNewsCount({ ofac: n.counts_by_scope.ofac.new, regulators: n.counts_by_scope.regulators.new, updates: n.counts.new });
        }
        catch { /* ignore */ } };
        upd();
        const t = setInterval(upd, 60000);
        window.addEventListener('news-changed', upd);
        return () => { clearInterval(t); window.removeEventListener('news-changed', upd); };
    }, []);
    (0, react_1.useEffect)(() => { const h = () => setRoute(parseRoute()); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h); }, []);
    // Tell the user when the server runs a different version from the page they have open (an update arrived, or an old server is running).
    (0, react_1.useEffect)(() => {
        const check = async () => { try {
            setServerVersion((await api_1.api.get('/health')).version || '');
        }
        catch { /* server stopped: shown elsewhere */ } };
        check();
        const t = setInterval(check, 60000);
        return () => clearInterval(t);
    }, []);
    (0, react_1.useEffect)(() => { reloadCases(); }, [route.page]);
    (0, react_1.useEffect)(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('theme', theme); }, [theme]);
    (0, react_1.useEffect)(() => { localStorage.setItem('sidebar', collapsed ? '1' : '0'); }, [collapsed]);
    const toggleSidebar = (v) => { localStorage.setItem('sidebar-user-choice', '1'); setCollapsed(v); };
    (0, react_1.useEffect)(() => { if (route.id && ['case', 'analysis', 'match', 'sanctions', 'pep', 'adverse', 'corporate', 'evidence', 'criteria'].includes(route.page))
        setActive(route.id); }, [route]);
    (0, react_1.useEffect)(() => { if (activeCase)
        localStorage.setItem('activeCase', String(activeCase));
    else
        localStorage.removeItem('activeCase'); }, [activeCase]);
    (0, react_1.useEffect)(() => {
        if (activeCase && cases.length && !cases.some(c => c.id === activeCase))
            setActive(null);
        else if (!activeCase && cases.length)
            setActive(cases[0].id); // most recently updated case
    }, [cases, activeCase]);
    const ctx = (0, react_1.useMemo)(() => ({ meta, reloadMeta, cases, reloadCases, activeCase, setActiveCase: setActive, route }), [meta, cases, activeCase, route, reloadMeta, reloadCases]);
    if (api_1.MODE === 'desktop' && !api_1.TOKEN)
        return (0, jsx_runtime_1.jsx)("div", { style: { padding: 40 }, children: (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "bad", title: "Session token missing.", children: ["Open AML Intelligence using START_AML.bat (or ", (0, jsx_runtime_1.jsx)("span", { className: "mono", children: "python backend/launcher.py" }), ")."] }) });
    if (error && !meta)
        return (0, jsx_runtime_1.jsx)("div", { style: { padding: 40 }, children: (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "bad", title: api_1.MODE === 'web' ? 'Cannot reach the AML Intelligence server.' : 'Cannot reach the local AML Intelligence service.', children: [error, " ", (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: reloadMeta, children: "Retry" })] }) });
    if (!meta)
        return (0, jsx_runtime_1.jsxs)("div", { style: { padding: 40 }, className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading AML Intelligence\u2026"] });
    const caseId = route.id ?? activeCase ?? undefined;
    const pages = {
        tools: (0, jsx_runtime_1.jsx)(Tools, {}), work: (0, jsx_runtime_1.jsx)(MyWork_1.default, {}), dashboard: (0, jsx_runtime_1.jsx)(Dashboard_1.default, {}), new: (0, jsx_runtime_1.jsx)(NewInvestigation_1.default, {}), cases: (0, jsx_runtime_1.jsx)(Cases_1.ActiveCases, {}), case: (0, jsx_runtime_1.jsx)(Cases_1.CaseWorkspace, { id: caseId }),
        analysis: (0, jsx_runtime_1.jsx)(ReportAnalysis_1.default, { id: caseId }), match: (0, jsx_runtime_1.jsx)(MatchCenter_1.default, { id: caseId }), sanctions: (0, jsx_runtime_1.jsx)(Sanctions_1.default, { id: caseId }),
        pep: (0, jsx_runtime_1.jsx)(Research_1.default, { id: caseId, mode: "pep" }), adverse: (0, jsx_runtime_1.jsx)(Research_1.default, { id: caseId, mode: "adverse" }), corporate: (0, jsx_runtime_1.jsx)(Research_1.default, { id: caseId, mode: "corporate" }),
        evidence: (0, jsx_runtime_1.jsx)(Evidence_1.default, { id: caseId }), criteria: (0, jsx_runtime_1.jsx)(CriteriaCheck_1.default, { id: caseId }), customers: (0, jsx_runtime_1.jsx)(Cases_1.CustomerDatabase, {}), casemgmt: (0, jsx_runtime_1.jsx)(Cases_1.CaseManagement, {}), bulk: (0, jsx_runtime_1.jsx)(Operations_1.Bulk, {}), monitoring: (0, jsx_runtime_1.jsx)(Operations_1.Monitoring, {}),
        reports: (0, jsx_runtime_1.jsx)(Reports_1.default, {}), audit: (0, jsx_runtime_1.jsx)(Admin_1.AuditTrail, {}), users: (0, jsx_runtime_1.jsx)(Users_1.default, {}), quicksearch: (0, jsx_runtime_1.jsx)(QuickSearch_1.default, {}), ubo: (0, jsx_runtime_1.jsx)(UboCheck_1.default, { id: route.id }, route.id ?? 'list'), news: (0, jsx_runtime_1.jsx)(News_1.NewsInbox, { scope: "regulators" }, "reg"), ofac: (0, jsx_runtime_1.jsx)(News_1.NewsInbox, { scope: "ofac" }, "ofac"), updates: (0, jsx_runtime_1.jsx)(News_1.NewsInbox, { scope: "all" }, "all"), regulators: (0, jsx_runtime_1.jsx)(News_1.NewsInbox, { scope: "regulators" }, "reg"), sources: (0, jsx_runtime_1.jsx)(News_1.SourceCatalogue, {}), fatf: (0, jsx_runtime_1.jsx)(Fatf_1.default, {}), api: (0, jsx_runtime_1.jsx)(Admin_1.ApiManagement, {}), settings: (0, jsx_runtime_1.jsx)(Admin_1.AppSettings, { theme: theme, setTheme: setTheme }), security: (0, jsx_runtime_1.jsx)(Admin_1.Security, {}), diagnostics: (0, jsx_runtime_1.jsx)(Admin_1.Diagnostics, {}),
    };
    const flush = route.page === 'match';
    return (0, jsx_runtime_1.jsx)(AppCtx.Provider, { value: ctx, children: (0, jsx_runtime_1.jsxs)("div", { className: (0, ui_1.cx)('shell', navOpen && 'nav-open'), children: [(0, jsx_runtime_1.jsx)("div", { className: "nav-scrim", onClick: () => setNavOpen(false), "aria-hidden": true }), (0, jsx_runtime_1.jsx)(Sidebar, { route: route, collapsed: collapsed, setCollapsed: toggleSidebar, pending: 0, logo: !!meta.settings.logo, newsCount: newsCount, workCount: 0 }), (0, jsx_runtime_1.jsxs)("div", { className: "main", children: [(0, jsx_runtime_1.jsxs)("header", { className: "topbar", children: [(0, jsx_runtime_1.jsx)("button", { className: "btn ghost icon nav-burger", onClick: () => setNavOpen(!navOpen), "aria-label": "Menu", children: (0, jsx_runtime_1.jsx)(lucide_react_1.PanelLeftOpen, { size: 18 }) }), (0, jsx_runtime_1.jsx)(CaseSwitcher, {}), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), meta.four_eyes?.enabled && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "info", title: "Supervisor approval required for selected decisions", children: "Four-eyes on" }), api_1.MODE === 'web' && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "info", title: "Web version \u2014 signed-in session", children: "Web" }), react_1.default.createElement('aml-tools', { 'case-id': caseId }), (0, jsx_runtime_1.jsx)("button", { className: "btn ghost icon", onClick: () => setTheme(theme === 'dark' ? 'light' : 'dark'), "aria-label": "Toggle dark mode", title: "Toggle light / dark theme", children: theme === 'dark' ? (0, jsx_runtime_1.jsx)(lucide_react_1.Sun, { size: 17 }) : (0, jsx_runtime_1.jsx)(lucide_react_1.Moon, { size: 17 }) }), (0, jsx_runtime_1.jsx)(auth_1.UserMenu, {}), meta.can_quit && (0, jsx_runtime_1.jsx)("button", { className: "btn ghost icon", title: "Quit AML Intelligence", "aria-label": "Quit AML Intelligence", onClick: async () => {
                                        if (!confirm('Stop AML Intelligence for all open windows? Save work in each window first. To close only this window, use its X button.'))
                                            return;
                                        try {
                                            await api_1.api.post('/shutdown');
                                        }
                                        catch {
                                            setDisconnected(true);
                                            return;
                                        }
                                        document.body.innerHTML = '<div style="padding:60px;font:16px Segoe UI,sans-serif">AML Intelligence has stopped. You can close this window.</div>';
                                    }, children: (0, jsx_runtime_1.jsx)(lucide_react_1.Power, { size: 17 }) })] }), serverVersion && serverVersion !== meta.version && (0, jsx_runtime_1.jsxs)("div", { className: "version-banner", role: "status", children: ["The server is running AML Intelligence ", (0, jsx_runtime_1.jsx)("b", { children: serverVersion }), " but this page is version ", (0, jsx_runtime_1.jsx)("b", { children: meta.version }), ".", (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => window.location.reload(), children: "Reload the page" }), (0, jsx_runtime_1.jsx)("span", { className: "tiny", children: "If it still shows the old version, close every AML Intelligence window and start it again." })] }), disconnected && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "warn", children: ["Connection lost. Keep this window open while it reconnects. If the service stopped, start AML Intelligence once and check Cases before submitting again. ", (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => { retryConnection(n => n + 1); void reloadCases(); }, children: "Reconnect" })] }), !disconnected && caseError && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "warn", children: ["Case list unavailable. ", caseError, " ", (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: reloadCases, children: "Retry" })] }), (0, jsx_runtime_1.jsx)("main", { className: (0, ui_1.cx)('content', flush && 'flush'), id: "main", children: pages[route.page] ?? (0, jsx_runtime_1.jsx)(MyWork_1.default, {}) }, route.page + ':' + (NAV[2].items.some(i => i.key === route.page) ? caseId : ''))] })] }) });
}
function App() {
    return (0, jsx_runtime_1.jsx)(ui_1.ToastProvider, { children: (0, jsx_runtime_1.jsx)(auth_1.AuthGate, { children: (0, jsx_runtime_1.jsx)(disclosure_1.DisclosureProvider, { children: (0, jsx_runtime_1.jsx)(AppInner, {}) }) }) });
}
function NeedCase({ page }) {
    const { cases } = (0, exports.useApp)();
    return (0, jsx_runtime_1.jsxs)("div", { className: "card card-pad", style: { maxWidth: 720 }, children: [(0, jsx_runtime_1.jsx)("h2", { children: "Select a case" }), (0, jsx_runtime_1.jsx)("p", { className: "muted", children: "This workspace works on one investigation at a time. Choose a case below or start a new investigation." }), (0, jsx_runtime_1.jsx)("div", { className: "col", children: cases.slice(0, 12).map(c => (0, jsx_runtime_1.jsxs)("button", { className: "btn", style: { justifyContent: 'flex-start' }, onClick: () => (0, exports.go)(`${page}/${c.id}`), children: [(0, jsx_runtime_1.jsx)("span", { className: "mono", children: c.ref }), " ", c.profile.full_name, " ", c.is_demo && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "DEMO" })] }, c.id)) }), (0, jsx_runtime_1.jsx)("div", { className: "row", style: { marginTop: 12 }, children: (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: () => (0, exports.go)('new'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.PlusCircle, { size: 16 }), "New case"] }) })] });
}

},
"api":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fmtDay = exports.fmtDate = exports.VERIF_TONE = exports.PROVIDER_TONE = exports.DECISION_TONE = exports.PRELIM_TONE = exports.STATUS_TONE = exports.fileUrl = exports.api = exports.ApiError = exports.setCsrf = exports.TOKEN = exports.MODE = void 0;
exports.download = download;
exports.waitJob = waitJob;
// Thin API client.
// Desktop: a per-launch session token is injected into index.html by the local server.
// Web version: the server sets an HttpOnly session cookie at sign-in; state-changing requests carry the CSRF token.
const meta = document.querySelector('meta[name="aml-token"]');
const modeMeta = document.querySelector('meta[name="aml-mode"]');
exports.MODE = modeMeta?.content === 'web' ? 'web' : 'desktop';
exports.TOKEN = exports.MODE === 'web' ? '' : ((meta?.content && meta.content !== '__AML_TOKEN__') ? meta.content : (localStorage.getItem('aml-dev-token') || ''));
let CSRF = '';
const setCsrf = (v) => { CSRF = v || ''; };
exports.setCsrf = setCsrf;
class ApiError extends Error {
    constructor(m, s) { super(m); this.status = s; }
}
exports.ApiError = ApiError;
async function req(method, path, body, raw = false) {
    const headers = exports.MODE === 'web' ? (method === 'GET' ? {} : { 'X-AML-CSRF': CSRF }) : { 'X-AML-Token': exports.TOKEN };
    let payload;
    if (body instanceof FormData)
        payload = body;
    else if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        payload = JSON.stringify(body);
    }
    let r;
    try {
        r = await fetch('/api' + path, { method, headers, body: payload, credentials: 'same-origin' });
    }
    catch {
        const where = exports.MODE === 'desktop' ? 'The local AML service is unreachable. Open AML Intelligence once from your usual launcher.' : 'The AML server is unreachable. Check your connection.';
        throw new ApiError(where + (method === 'GET' ? '' : ' Check whether your changes were saved before trying again.'), 0);
    }
    if (!r.ok) {
        let msg = r.statusText;
        let code = '';
        try {
            const j = await r.json();
            msg = typeof j.detail === 'string' ? j.detail : JSON.stringify(j.detail);
            code = j.code || '';
        }
        catch { /* ignore */ }
        if (exports.MODE === 'web' && ['login_required', 'password_change_required', 'mfa_setup_required'].includes(code) && !path.startsWith('/auth/'))
            window.dispatchEvent(new CustomEvent('aml-auth', { detail: code }));
        throw new ApiError(msg || `Request failed (${r.status})`, r.status);
    }
    if (raw)
        return r;
    const ct = r.headers.get('content-type') || '';
    return (ct.includes('json') ? r.json() : r.text());
}
exports.api = {
    get: (p) => req('GET', p),
    post: (p, b) => req('POST', p, b ?? {}),
    put: (p, b) => req('PUT', p, b ?? {}),
    patch: (p, b) => req('PATCH', p, b ?? {}),
    del: (p) => req('DELETE', p),
    raw: (p) => req('GET', p, undefined, true),
};
const fileUrl = (p) => exports.MODE === 'web' ? `/api${p}` : `/api${p}${p.includes('?') ? '&' : '?'}t=${encodeURIComponent(exports.TOKEN)}`;
exports.fileUrl = fileUrl;
async function download(path, fallbackName = 'download') {
    const r = await exports.api.raw(path);
    const blob = await r.blob();
    const cd = r.headers.get('content-disposition') || '';
    const m = /filename="([^"]+)"/.exec(cd);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = m ? m[1] : fallbackName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function waitJob(id, onUpdate, signal) {
    for (;;) {
        const j = await exports.api.get(`/jobs/${id}`);
        onUpdate?.(j);
        if (!['queued', 'running'].includes(j.status) || signal?.stop)
            return j;
        await new Promise(r => setTimeout(r, 700));
    }
}
exports.STATUS_TONE = {
    'Exact agreement': 'ok', 'Partial agreement': 'ok', 'Possible variation': 'warn', 'Contradictory information': 'bad',
    'Missing information': '', 'Not comparable': '', 'Requires verification': 'warn',
};
exports.PRELIM_TONE = { strong: 'bad', possible: 'warn', conflicting: 'purple', insufficient: '' };
exports.DECISION_TONE = {
    'Positive Match': 'bad', 'Possible Match': 'warn', 'False Positive': 'ok', 'Insufficient Information': '', 'Pending Review': 'info', 'Escalated': 'purple',
};
exports.PROVIDER_TONE = { 'Positive Match': 'bad', 'Possible Match': 'warn', 'False Positive': 'ok', 'Pending Review': 'info' };
exports.VERIF_TONE = {
    'Verified original source': 'ok', 'Secondary source': 'info', 'Search snippet only': 'warn', 'Inaccessible source': 'bad', 'Unverified claim': 'warn', 'AI-generated interpretation': 'purple',
};
const fmtDate = (s) => s ? new Date(s).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';
exports.fmtDate = fmtDate;
const fmtDay = (s) => s ? new Date(s.length === 10 ? s + 'T00:00:00' : s).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '—';
exports.fmtDay = fmtDay;

},
"auth":function(require,exports,module){
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.roleAtLeast = exports.useAuth = void 0;
exports.AuthGate = AuthGate;
exports.PasswordForm = PasswordForm;
exports.MfaSetup = MfaSetup;
exports.UserMenu = UserMenu;
const jsx_runtime_1 = require("react/jsx-runtime");
// Web version: sign-in, forced password change / MFA set-up, user menu and idle handling.
const react_1 = __importStar(require("react"));
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const ui_1 = require("ui");
const AuthCtx = react_1.default.createContext(null);
const useAuth = () => react_1.default.useContext(AuthCtx);
exports.useAuth = useAuth;
const roleAtLeast = (user, role) => !user || api_1.MODE !== 'web' || ['Analyst', 'Reviewer', 'Admin'].indexOf(user.role) >= ['Analyst', 'Reviewer', 'Admin'].indexOf(role);
exports.roleAtLeast = roleAtLeast;
function AuthGate({ children }) {
    const [auth, setAuth] = (0, react_1.useState)(api_1.MODE === 'desktop' ? { mode: 'desktop', user: null } : null);
    const [notice, setNotice] = (0, react_1.useState)('');
    const refresh = (0, react_1.useCallback)(async () => {
        if (api_1.MODE !== 'web')
            return;
        try {
            const s = await api_1.api.get('/auth/status');
            (0, api_1.setCsrf)(s.csrf || '');
            setAuth(s);
        }
        catch (e) {
            setNotice(e.message);
            setAuth({ mode: 'web', user: null });
        }
    }, []);
    const logout = (0, react_1.useCallback)(async () => { try {
        await api_1.api.post('/auth/logout');
    }
    catch { /* already gone */ } (0, api_1.setCsrf)(''); setAuth({ mode: 'web', user: null }); }, []);
    (0, react_1.useEffect)(() => { refresh(); }, [refresh]);
    (0, react_1.useEffect)(() => {
        const h = (e) => {
            const code = e.detail;
            if (code === 'login_required') {
                setNotice('Your session ended after a period of inactivity. Sign in again.');
                (0, api_1.setCsrf)('');
                setAuth({ mode: 'web', user: null });
            }
            else
                refresh();
        };
        window.addEventListener('aml-auth', h);
        return () => window.removeEventListener('aml-auth', h);
    }, [refresh]);
    // Keep the server session alive while the person is actually working; it expires when they are away.
    const last = (0, react_1.useRef)(0);
    (0, react_1.useEffect)(() => {
        if (api_1.MODE !== 'web' || !auth?.user)
            return;
        const ping = () => { const t = Date.now(); if (t - last.current > 120000) {
            last.current = t;
            api_1.api.get('/auth/status').then(s => { if (!s.user) {
                setNotice('Your session ended after a period of inactivity. Sign in again.');
                setAuth(s);
            } }).catch(() => { });
        } };
        window.addEventListener('keydown', ping);
        window.addEventListener('mousedown', ping);
        return () => { window.removeEventListener('keydown', ping); window.removeEventListener('mousedown', ping); };
    }, [auth?.user]);
    if (!auth)
        return (0, jsx_runtime_1.jsxs)("div", { style: { padding: 40 }, className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading\u2026"] });
    if (auth.mode === 'web' && !auth.user)
        return (0, jsx_runtime_1.jsx)(Login, { state: auth, notice: notice, onDone: s => { setNotice(''); (0, api_1.setCsrf)(s.csrf || ''); setAuth(s); } });
    if (auth.mode === 'web' && auth.must_change_pw)
        return (0, jsx_runtime_1.jsx)(Centered, { title: "Choose your own password", children: (0, jsx_runtime_1.jsx)(PasswordForm, { forced: true, onDone: refresh }) });
    if (auth.mode === 'web' && auth.mfa_setup_required)
        return (0, jsx_runtime_1.jsxs)(Centered, { title: "Set up two-factor authentication", children: [(0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", children: "This server requires a code from an authenticator app (Microsoft Authenticator, Google Authenticator, Authy\u2026) at every sign-in." }), (0, jsx_runtime_1.jsx)(MfaSetup, { onDone: refresh })] });
    return (0, jsx_runtime_1.jsx)(AuthCtx.Provider, { value: { auth, refresh, logout }, children: children });
}
function Centered({ title, children }) {
    return (0, jsx_runtime_1.jsx)("div", { className: "login-wrap", children: (0, jsx_runtime_1.jsxs)("div", { className: "card card-pad login-card", children: [(0, jsx_runtime_1.jsxs)("div", { className: "login-brand", children: [(0, jsx_runtime_1.jsx)("div", { className: "brand-mark", "aria-hidden": true, children: "A" }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("b", { children: "AML Intelligence" }), (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: "Web version" })] })] }), (0, jsx_runtime_1.jsx)("h2", { children: title }), children] }) });
}
function Login({ state, notice, onDone }) {
    const [f, setF] = (0, react_1.useState)({ username: '', password: '', code: '' });
    const [needCode, setNeedCode] = (0, react_1.useState)(false);
    const [err, setErr] = (0, react_1.useState)('');
    const [busy, setBusy] = (0, react_1.useState)(false);
    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr('');
        try {
            const r = await fetch('/api/auth/login', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, code: needCode ? f.code : undefined }) });
            const j = await r.json();
            if (r.ok)
                onDone(j);
            else if (j.code === 'mfa_required') {
                if (needCode)
                    setErr(j.detail);
                setNeedCode(true);
            }
            else
                setErr(j.detail || 'Sign-in failed');
        }
        catch (x) {
            setErr(x.message);
        }
        finally {
            setBusy(false);
        }
    };
    return (0, jsx_runtime_1.jsxs)(Centered, { title: "Sign in", children: [notice && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: notice }), state.first_run && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "info", title: "No account exists yet.", children: ["An administrator creates the first account on the server: ", (0, jsx_runtime_1.jsx)("span", { className: "mono", children: "python -m aml_intel.admin create-user --role Admin" }), " (the Windows start script does this for you)."] }), (0, jsx_runtime_1.jsxs)("form", { onSubmit: submit, className: "col", style: { gap: 10 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Username", children: (0, jsx_runtime_1.jsx)("input", { className: "input", autoComplete: "username", autoFocus: true, value: f.username, onChange: e => setF({ ...f, username: e.target.value }), disabled: needCode }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Password", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "password", autoComplete: "current-password", value: f.password, onChange: e => setF({ ...f, password: e.target.value }), disabled: needCode }) }), needCode && (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "6-digit code from your authenticator app", children: (0, jsx_runtime_1.jsx)("input", { className: "input mono", inputMode: "numeric", autoComplete: "one-time-code", autoFocus: true, maxLength: 7, value: f.code, onChange: e => setF({ ...f, code: e.target.value }) }) }), err && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: err }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", disabled: busy || !f.username || !f.password, children: [busy ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : (0, jsx_runtime_1.jsx)(lucide_react_1.KeyRound, { size: 16 }), needCode ? 'Verify code' : 'Sign in'] })] }), (0, jsx_runtime_1.jsx)("p", { className: "tiny muted", style: { marginTop: 14 }, children: "Five wrong attempts lock the account for 15 minutes. Every sign-in is recorded in the audit trail with its IP address." })] });
}
function PasswordForm({ forced, onDone }) {
    const toast = (0, ui_1.useToast)();
    const [f, setF] = (0, react_1.useState)({ old: '', new: '', again: '' });
    const [err, setErr] = (0, react_1.useState)('');
    const submit = async (e) => {
        e.preventDefault();
        setErr('');
        if (f.new !== f.again)
            return setErr('The new passwords do not match.');
        try {
            await api_1.api.post('/auth/password', { old: f.old, new: f.new });
            toast('Password changed', 'ok');
            onDone();
        }
        catch (x) {
            setErr(x.message);
        }
    };
    return (0, jsx_runtime_1.jsxs)("form", { onSubmit: submit, className: "col", style: { gap: 10 }, children: [forced && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", children: "Your password was set by an administrator. Choose your own before continuing." }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Current password", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "password", autoComplete: "current-password", value: f.old, onChange: e => setF({ ...f, old: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "New password", hint: "At least 12 characters; not containing your username. A short sentence works well.", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "password", autoComplete: "new-password", value: f.new, onChange: e => setF({ ...f, new: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Repeat new password", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "password", autoComplete: "new-password", value: f.again, onChange: e => setF({ ...f, again: e.target.value }) }) }), err && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: err }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", disabled: !f.old || !f.new, children: "Change password" })] });
}
function MfaSetup({ onDone }) {
    const toast = (0, ui_1.useToast)();
    const [s, setS] = (0, react_1.useState)(null);
    const [code, setCode] = (0, react_1.useState)('');
    const [err, setErr] = (0, react_1.useState)('');
    (0, react_1.useEffect)(() => { api_1.api.post('/auth/mfa/begin').then(setS).catch(e => setErr(e.message)); }, []);
    const confirm = async () => { setErr(''); try {
        await api_1.api.post('/auth/mfa/confirm', { code });
        toast('Two-factor authentication is on', 'ok');
        onDone();
    }
    catch (e) {
        setErr(e.message);
    } };
    if (!s)
        return err ? (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: err }) : (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Preparing\u2026"] });
    return (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 10 }, children: [(0, jsx_runtime_1.jsxs)("ol", { className: "small", style: { margin: 0, paddingLeft: 18 }, children: [(0, jsx_runtime_1.jsx)("li", { children: "Open your authenticator app and add an account." }), (0, jsx_runtime_1.jsx)("li", { children: "Scan the code, or type the key below." }), (0, jsx_runtime_1.jsx)("li", { children: "Enter the 6-digit code the app shows." })] }), s.qr_svg && (0, jsx_runtime_1.jsx)("div", { className: "qr", dangerouslySetInnerHTML: { __html: s.qr_svg } }), (0, jsx_runtime_1.jsxs)("div", { className: "small", children: ["Key: ", (0, jsx_runtime_1.jsx)("span", { className: "mono", children: s.secret })] }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "6-digit code", children: (0, jsx_runtime_1.jsx)("input", { className: "input mono", inputMode: "numeric", maxLength: 7, value: code, onChange: e => setCode(e.target.value) }) }), err && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: err }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: confirm, disabled: code.replace(/\s/g, '').length !== 6, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ShieldCheck, { size: 16 }), "Turn on"] })] });
}
function UserMenu() {
    const { auth, refresh, logout } = (0, exports.useAuth)();
    const toast = (0, ui_1.useToast)();
    const [open, setOpen] = (0, react_1.useState)(false);
    const [dlg, setDlg] = (0, react_1.useState)('');
    const [pw, setPw] = (0, react_1.useState)('');
    if (auth.mode !== 'web' || !auth.user)
        return null;
    const u = auth.user;
    return (0, jsx_runtime_1.jsxs)("div", { style: { position: 'relative' }, children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn ghost sm user-pill", onClick: () => setOpen(!open), "aria-haspopup": "menu", "aria-expanded": open, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.UserCircle2, { size: 17 }), (0, jsx_runtime_1.jsx)("span", { className: "hide-sm", children: u.display_name || u.username }), (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: u.role === 'Admin' ? 'purple' : u.role === 'Reviewer' ? 'info' : '', children: u.role })] }), open && (0, jsx_runtime_1.jsxs)("div", { className: "card menu", role: "menu", onMouseLeave: () => setOpen(false), children: [(0, jsx_runtime_1.jsxs)("div", { className: "small muted", style: { padding: '8px 12px' }, children: ["Signed in as ", (0, jsx_runtime_1.jsx)("b", { children: u.username }), " \u00B7 sessions end after ", auth.idle_minutes, " min without activity"] }), (0, jsx_runtime_1.jsxs)("button", { className: "menu-item", onClick: () => { setDlg('password'); setOpen(false); }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.KeyRound, { size: 15 }), "Change password"] }), u.mfa_enabled ? (0, jsx_runtime_1.jsxs)("button", { className: "menu-item", onClick: () => { setDlg('mfa-off'); setOpen(false); }, disabled: auth.require_mfa, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ShieldCheck, { size: 15 }), "Two-factor: on", auth.require_mfa ? ' (required)' : ' — turn off'] })
                        : (0, jsx_runtime_1.jsxs)("button", { className: "menu-item", onClick: () => { setDlg('mfa'); setOpen(false); }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ShieldCheck, { size: 15 }), "Set up two-factor authentication"] }), (0, jsx_runtime_1.jsxs)("button", { className: "menu-item", onClick: logout, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.LogOut, { size: 15 }), "Sign out"] })] }), dlg === 'password' && (0, jsx_runtime_1.jsx)(ui_1.Modal, { title: "Change password", onClose: () => setDlg(''), children: (0, jsx_runtime_1.jsx)(PasswordForm, { onDone: () => setDlg('') }) }), dlg === 'mfa' && (0, jsx_runtime_1.jsx)(ui_1.Modal, { title: "Two-factor authentication", onClose: () => setDlg(''), children: (0, jsx_runtime_1.jsx)(MfaSetup, { onDone: () => { setDlg(''); refresh(); } }) }), dlg === 'mfa-off' && (0, jsx_runtime_1.jsx)(ui_1.Modal, { title: "Turn off two-factor authentication", onClose: () => setDlg(''), footer: (0, jsx_runtime_1.jsx)("button", { className: "btn danger", onClick: async () => { try {
                        await api_1.api.post('/auth/mfa/disable', { password: pw });
                        toast('Two-factor turned off', 'ok');
                        setDlg('');
                        refresh();
                    }
                    catch (e) {
                        toast(e.message, 'bad');
                    } }, children: "Turn off" }), children: (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Your password", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "password", value: pw, onChange: e => setPw(e.target.value) }) }) })] });
}

},
"disclosure":function(require,exports,module){
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.useDisclose = void 0;
exports.DisclosureProvider = DisclosureProvider;
const jsx_runtime_1 = require("react/jsx-runtime");
// "What will be sent, and where" — shown before every external request about a case. The server builds the list; the request
// then runs only with the single-use confirmation it returns.
const react_1 = __importStar(require("react"));
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const ui_1 = require("ui");
const Ctx = react_1.default.createContext(null);
const useDisclose = () => (0, react_1.useContext)(Ctx);
exports.useDisclose = useDisclose;
function DisclosureProvider({ children }) {
    const [p, setP] = (0, react_1.useState)(null);
    const [err, setErr] = (0, react_1.useState)('');
    const [busy, setBusy] = (0, react_1.useState)(false);
    const res = (0, react_1.useRef)(null);
    const disclose = (0, react_1.useCallback)(async (action, caseId, params) => {
        setErr('');
        setBusy(true);
        setP({ loading: true });
        try {
            setP(await api_1.api.post('/disclosure/preview', { action, case_id: caseId, params }));
        }
        catch (e) {
            setErr(e.message);
            setP({ error: true });
        }
        finally {
            setBusy(false);
        }
        return new Promise(r => { res.current = r; });
    }, []);
    const close = (id) => { res.current?.(id); res.current = null; setP(null); };
    return (0, jsx_runtime_1.jsxs)(Ctx.Provider, { value: disclose, children: [children, p && (0, jsx_runtime_1.jsxs)(ui_1.Modal, { wide: true, title: "Before anything is sent \u2014 please review", onClose: () => close(null), footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => close(null), children: "Cancel \u2014 send nothing" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", disabled: busy || !p.id, onClick: () => close(p.id), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Send, { size: 15 }), p.nothing_personal_sent ? 'Continue' : 'Send exactly this and run'] })] }), children: [busy && (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Working out what would be sent\u2026"] }), err && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: err }), p.items && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: p.nothing_personal_sent ? 'ok' : 'warn', title: p.nothing_personal_sent ? 'No personal data leaves the server.' : 'The values below will leave this server.', children: p.note }), (0, jsx_runtime_1.jsx)("div", { className: "disclosure-list", children: p.items.map((it, i) => (0, jsx_runtime_1.jsxs)("div", { className: "disclosure-item", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", style: { gap: 8 }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Globe2, { size: 15 }), (0, jsx_runtime_1.jsx)("b", { children: it.destination }), it.hosts.map((h) => (0, jsx_runtime_1.jsx)("span", { className: "mono tiny host", children: h }, h)), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), it.personal ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "warn", children: "sends case data" }) : (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "ok", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Lock, { size: 11 }), " no personal data"] })] }), (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: it.purpose }), it.data.length > 0 && (0, jsx_runtime_1.jsx)("table", { className: "tbl small", style: { marginTop: 6 }, children: (0, jsx_runtime_1.jsx)("tbody", { children: it.data.map((d, j) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { style: { width: 190 }, className: "muted", children: d.field }), (0, jsx_runtime_1.jsx)("td", { children: String(d.value).length > 400
                                                                ? (0, jsx_runtime_1.jsxs)("details", { children: [(0, jsx_runtime_1.jsxs)("summary", { children: [String(d.value).slice(0, 160), "\u2026 (", String(d.value).length, " characters \u2014 show all)"] }), (0, jsx_runtime_1.jsx)("pre", { className: "pre-wrap", children: d.value })] })
                                                                : (0, jsx_runtime_1.jsx)("span", { className: "mono", children: d.value }) })] }, j)) }) })] }, i)) }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", style: { marginTop: 8 }, children: "Your confirmation, the destinations, the field names and a fingerprint of the values are recorded in the audit trail. This confirmation is valid for 10 minutes and only for exactly this request." })] })] })] });
}

},
"main":function(require,exports,module){
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importDefault(require("react"));
const client_1 = require("react-dom/client");
const App_1 = __importDefault(require("App"));
void 0;
void 0;
document.documentElement.dataset.theme = localStorage.getItem('theme') || 'light';
(0, client_1.createRoot)(document.getElementById('root')).render((0, jsx_runtime_1.jsx)(react_1.default.StrictMode, { children: (0, jsx_runtime_1.jsx)(App_1.default, {}) }));

},
"pages/Admin":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScrollText = void 0;
exports.ApiManagement = ApiManagement;
exports.AppSettings = AppSettings;
exports.AuditTrail = AuditTrail;
exports.Security = Security;
exports.Diagnostics = Diagnostics;
exports.SelfTest = SelfTest;
const jsx_runtime_1 = require("react/jsx-runtime");
const IdentityReview_1 = require("pages/IdentityReview");
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
Object.defineProperty(exports, "ScrollText", { enumerable: true, get: function () { return lucide_react_1.ScrollText; } });
const api_1 = require("api");
const App_1 = require("App");
const ui_1 = require("ui");
function ApiManagement() {
    const [cat, setCat] = (0, react_1.useState)(null);
    const [lists, setLists] = (0, react_1.useState)(null);
    const [settings, setSettings] = (0, react_1.useState)(null);
    const [job, setJob] = (0, react_1.useState)(null);
    const [keys, setKeys] = (0, react_1.useState)({});
    const fileRefs = (0, react_1.useRef)({});
    const toast = (0, ui_1.useToast)();
    const load = () => { api_1.api.get('/research/catalogue').then(setCat); api_1.api.get('/lists').then(setLists); api_1.api.get('/settings').then(setSettings); };
    (0, react_1.useEffect)(() => { load(); }, []);
    if (!cat || !lists || !settings)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading\u2026"] });
    const toggle = async (name, on) => {
        const src = on ? [...settings.research_sources, name] : settings.research_sources.filter((x) => x !== name);
        setSettings(await api_1.api.put('/settings', { research_sources: src }));
        load();
    };
    const runJob = async (p) => { try {
        const j = await p;
        setJob(j);
        await (0, api_1.waitJob)(j.id, setJob);
        load();
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "API management", desc: "Configure screening and research connectors individually. Each connector can be enabled, disabled or replaced without affecting the rest of the application." }), job && (0, jsx_runtime_1.jsx)("div", { style: { marginBottom: 12 }, children: (0, jsx_runtime_1.jsx)(ui_1.JobPanel, { job: job, onCancel: () => api_1.api.post(`/jobs/${job.id}/cancel`) }) }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Company registers (UBO Check)", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.KeyRound, { size: 16 }), style: { marginBottom: 14 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "small", style: { marginBottom: 8 }, children: [(0, jsx_runtime_1.jsx)("b", { children: "UK Companies House" }), " \u2014 persons with significant control, read through the official Public Data API. ", (0, jsx_runtime_1.jsx)("b", { children: "Free" }), ": create an account at", ' ', (0, jsx_runtime_1.jsx)("a", { href: "https://developer.company-information.service.gov.uk/", target: "_blank", rel: "noopener noreferrer", children: "developer.company-information.service.gov.uk" }), ", register an application and copy its REST API key. Only the company number is sent. ", (0, jsx_runtime_1.jsx)("b", { children: "GLEIF" }), " parent companies need no key. Other countries: one-click manual registry search."] }), (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [settings.secrets?.['Companies House (free key)'] ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "ok", children: "Key stored" }) : (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "warn", children: "No key" }), (0, jsx_runtime_1.jsx)("input", { className: "input", style: { maxWidth: 360 }, type: "password", autoComplete: "off", placeholder: "Paste the Companies House API key", value: keys['Companies House (free key)'] || '', onChange: e => setKeys({ ...keys, 'Companies House (free key)': e.target.value }) }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: async () => { try {
                                    await api_1.api.put(`/settings/secret/${encodeURIComponent('Companies House (free key)')}`, { value: keys['Companies House (free key)'] || '' });
                                    setKeys({ ...keys, 'Companies House (free key)': '' });
                                    toast(keys['Companies House (free key)'] ? 'Key stored encrypted' : 'Key removed', 'ok');
                                    load();
                                }
                                catch (e) {
                                    toast(e.message, 'bad');
                                } }, children: keys['Companies House (free key)'] ? 'Save' : 'Clear' }), (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "On a server you can set COMPANIES_HOUSE_API_KEY instead (it then overrides this field)." })] })] }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Official sanctions lists", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.ShieldCheck, { size: 16 }), pad: false, style: { marginBottom: 14 }, children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "List" }), (0, jsx_runtime_1.jsx)("th", { children: "Status" }), (0, jsx_runtime_1.jsx)("th", { children: "Records" }), (0, jsx_runtime_1.jsx)("th", { children: "Published" }), (0, jsx_runtime_1.jsx)("th", { children: "Retrieved" }), (0, jsx_runtime_1.jsx)("th", { children: "SHA-256" }), (0, jsx_runtime_1.jsx)("th", { children: "Actions" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: Object.values(lists).map((l) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)("b", { children: l.label }), (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [(0, jsx_runtime_1.jsx)("a", { href: l.page, target: "_blank", rel: "noopener noreferrer", children: "Official page" }), " \u00B7 ", l.coverage] })] }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: !l.cached ? 'bad' : l.stale ? 'warn' : 'ok', children: !l.cached ? 'Not downloaded' : l.stale ? 'Stale' : 'Current' }), l.meta?.refresh_error && (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: l.meta.refresh_error })] }), (0, jsx_runtime_1.jsx)("td", { children: l.meta?.count?.toLocaleString() ?? '—' }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: l.meta?.published ?? '—' }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: l.meta ? `${(0, api_1.fmtDate)(l.meta.retrieved_at)} · ${l.meta.mode}` : '—' }), (0, jsx_runtime_1.jsx)("td", { className: "mono tiny", children: l.meta?.sha256?.slice(0, 12) ?? '' }), (0, jsx_runtime_1.jsxs)("td", { className: "row nowrap", children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => runJob(api_1.api.post(`/lists/${l.key}/refresh`)), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.RefreshCw, { size: 13 }), "Download"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => fileRefs.current[l.key]?.click(), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Upload, { size: 13 }), "Import XML"] }), (0, jsx_runtime_1.jsx)("input", { type: "file", hidden: true, accept: ".xml", ref: el => { fileRefs.current[l.key] = el; }, onChange: async (e) => {
                                                    const f = e.target.files?.[0];
                                                    if (!f)
                                                        return;
                                                    const fd = new FormData();
                                                    fd.append('file', f);
                                                    try {
                                                        await api_1.api.post(`/lists/${l.key}/import`, fd);
                                                        toast(`${l.key} imported`, 'ok');
                                                        load();
                                                    }
                                                    catch (er) {
                                                        toast(er.message, 'bad');
                                                    }
                                                    e.target.value = '';
                                                } })] })] }, l.key)) })] }) }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Research connectors", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.KeyRound, { size: 16 }), pad: false, actions: (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => runJob(api_1.api.post('/research/health', {})), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Check, { size: 14 }), "Health check enabled sources"] }), children: [(0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", children: "Free, keyless sources are enabled by default. Keyed services that may incur charges stay disabled until you store your own key and enable them. Health checks use the neutral term \u201CUnited Nations\u201D \u2014 no customer data." }), (0, jsx_runtime_1.jsxs)("table", { className: "tbl", style: { marginTop: 8 }, children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Enabled" }), (0, jsx_runtime_1.jsx)("th", { children: "Source" }), (0, jsx_runtime_1.jsx)("th", { children: "Category" }), (0, jsx_runtime_1.jsx)("th", { children: "Health" }), (0, jsx_runtime_1.jsx)("th", { children: "API key" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: cat.sources.map((s) => {
                                    const h = cat.health[s.name];
                                    return (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("input", { type: "checkbox", "aria-label": `Enable ${s.name}`, checked: s.enabled, disabled: s.requires_key && !s.has_key && !s.enabled, onChange: e => toggle(s.name, e.target.checked) }) }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)("b", { children: s.name }), s.paid_possible && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "warn", children: "may incur cost" }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: s.description })] }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: s.category }), (0, jsx_runtime_1.jsx)("td", { children: h ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: (0, ui_1.sourceTone)(h.status), children: h.status }), (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [(0, api_1.fmtDate)(h.checked_at), " ", h.error] })] }) : (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "not checked" }) }), (0, jsx_runtime_1.jsx)("td", { children: s.requires_key ? (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)("input", { className: "input", type: "password", placeholder: s.has_key ? '•••••• stored (encrypted)' : 'Paste key', value: keys[s.name] || '', onChange: e => setKeys({ ...keys, [s.name]: e.target.value }), style: { maxWidth: 200 } }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: async () => { await api_1.api.put(`/settings/secret/${encodeURIComponent(s.name)}`, { value: keys[s.name] || '' }); setKeys({ ...keys, [s.name]: '' }); toast(keys[s.name] ? 'Key stored encrypted' : 'Key removed', 'ok'); load(); }, children: keys[s.name] ? 'Save' : 'Clear' })] }) : (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "No key needed" }) })] }, s.name);
                                }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "card-pad small muted", children: ["Google, Bing, Yahoo, DuckDuckGo, Brave and official registries without a licensed API are available as clearly-labelled ", (0, jsx_runtime_1.jsx)("b", { children: "manual browser searches" }), " in the research pages. They are never scraped or presented as automatic integrations. Authentication, CAPTCHAs, quotas and rate limits are never bypassed."] })] })] });
}
// Dedicated readers for known provider layouts. A report that matches none — or whose reader is off — goes through the general reader.
function ReportFormats() {
    const toast = (0, ui_1.useToast)();
    const [f, setF] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => { api_1.api.get('/report-formats').then(setF).catch(() => { }); }, []);
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Report formats", children: [(0, jsx_runtime_1.jsxs)("p", { className: "small", style: { marginTop: 0 }, children: ["Every PDF is read by the ", (0, jsx_runtime_1.jsx)("b", { children: "general reader" }), ", which finds the customer details and each listed person and links to the page. A dedicated reader is used only when a report exactly matches that provider\u2019s layout. Switch off any you do not use; new formats can be added later by a developer."] }), f ? f.map(x => (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: x.enabled, onChange: async (e) => {
                            try {
                                setF(await api_1.api.put('/report-formats', { name: x.name, enabled: e.target.checked }));
                                toast('Saved', 'ok');
                            }
                            catch (er) {
                                toast(er.message, 'bad');
                            }
                        } }), (0, jsx_runtime_1.jsx)("span", { children: x.name })] }, x.name)) : (0, jsx_runtime_1.jsx)(ui_1.Spinner, {})] });
}
function AppSettings({ theme, setTheme }) {
    const [s, setS] = (0, react_1.useState)(null);
    const [ai, setAi] = (0, react_1.useState)(null);
    const [key, setKey] = (0, react_1.useState)('');
    const [models, setModels] = (0, react_1.useState)([]);
    const [testing, setTesting] = (0, react_1.useState)(false);
    const [logoBusy, setLogoBusy] = (0, react_1.useState)(false);
    const logoRef = (0, react_1.useRef)(null);
    const { reloadMeta } = (0, App_1.useApp)();
    const toast = (0, ui_1.useToast)();
    (0, react_1.useEffect)(() => { api_1.api.get('/settings').then(setS); api_1.api.get('/ai').then(setAi); }, []);
    if (!s || !ai)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading\u2026"] });
    const save = async (b) => { try {
        setS(await api_1.api.put('/settings', b));
        reloadMeta();
        toast('Settings saved', 'ok');
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    const saveAi = async (b) => { try {
        setAi(await api_1.api.put('/ai', b));
        toast('AI settings saved', 'ok');
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Application settings" }), (0, jsx_runtime_1.jsxs)("div", { className: "grid g2", style: { alignItems: 'start', marginBottom: 14 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Everyday use", children: (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: s.simple_mode === false, onChange: e => save({ simple_mode: !e.target.checked }) }), (0, jsx_runtime_1.jsxs)("span", { children: [(0, jsx_runtime_1.jsx)("b", { children: "Expand the navigation menu" }), " \u00B7 Pin advanced tools to the sidebar. You can always find them in All tools."] })] }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Your average minutes per case before this application", hint: "Your own measurement, used only to compare with the time the application records. Leave empty if not measured.", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "number", min: "1", value: s.baseline_minutes ?? '', onChange: e => setS({ ...s, baseline_minutes: e.target.value }), onBlur: () => save({ baseline_minutes: s.baseline_minutes ? Number(s.baseline_minutes) : null }) }) })] }) }), (0, jsx_runtime_1.jsx)(ReportFormats, {})] }), (0, jsx_runtime_1.jsxs)("div", { className: "grid g2", style: { alignItems: 'start' }, children: [(0, jsx_runtime_1.jsx)(ui_1.Card, { title: "General", children: (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Theme", children: (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("button", { className: `chip ${theme === 'light' ? 'on' : ''}`, onClick: () => setTheme('light'), children: "Light" }), (0, jsx_runtime_1.jsx)("button", { className: `chip ${theme === 'dark' ? 'on' : ''}`, onClick: () => setTheme('dark'), children: "Dark" })] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Sanctions name-similarity threshold", hint: "0.60\u20130.99. Lower = more candidates to review. Not validated as a calibrated threshold \u2014 test with your own data before production use.", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "number", step: "0.01", min: "0.6", max: "0.99", value: s.threshold, onChange: e => setS({ ...s, threshold: e.target.value }), onBlur: () => save({ threshold: Number(s.threshold) }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Internal target for working a new case (days)", hint: "Your team's own target, shown in My work. Leave empty for no target. Not a legal deadline.", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "number", min: "1", value: s.target_days ?? '', onChange: e => setS({ ...s, target_days: e.target.value }), onBlur: () => save({ target_days: s.target_days ? Number(s.target_days) : null }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Default review period for new cases (days)", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "number", min: "0", value: s.default_review_days, onChange: e => setS({ ...s, default_review_days: e.target.value }), onBlur: () => save({ default_review_days: Number(s.default_review_days) }) }) }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: s.ocr_enabled, onChange: e => save({ ocr_enabled: e.target.checked }) }), (0, jsx_runtime_1.jsx)("span", { children: "Enable local OCR by default" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: s.offline_mode, onChange: e => save({ offline_mode: e.target.checked }) }), (0, jsx_runtime_1.jsxs)("span", { children: [(0, jsx_runtime_1.jsx)("b", { children: "Offline mode" }), " \u2014 no external connections (cached sanctions lists only; research disabled)"] })] })] }) }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Branding", children: [(0, jsx_runtime_1.jsx)("p", { className: "small muted", style: { marginTop: 0 }, children: "The official XM logo is downloaded from the image that xm.com publishes (XM CDN) \u2014 it is never redrawn. It appears in the sidebar and on every report." }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginTop: 10 }, children: [s.logo && (0, jsx_runtime_1.jsx)("span", { className: "logo-pill", style: { border: '1px solid var(--border)' }, children: (0, jsx_runtime_1.jsx)("img", { src: `/logo.png?${Date.now()}`, alt: "Current logo" }) }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", disabled: logoBusy, onClick: async () => { setLogoBusy(true); try {
                                            await api_1.api.post('/logo/official');
                                            await reloadMeta();
                                            setS({ ...s, logo: true });
                                            toast('Official XM logo installed', 'ok');
                                        }
                                        catch (e) {
                                            toast(e.message, 'bad');
                                        }
                                        finally {
                                            setLogoBusy(false);
                                        } }, children: [logoBusy ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : (0, jsx_runtime_1.jsx)(lucide_react_1.Download, { size: 15 }), "Download official logo from xm.com"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: () => logoRef.current?.click(), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Upload, { size: 15 }), "Upload a file instead"] }), s.logo && (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: async () => { await api_1.api.del('/logo'); reloadMeta(); setS({ ...s, logo: null }); }, children: "Remove" }), (0, jsx_runtime_1.jsx)("input", { ref: logoRef, type: "file", hidden: true, accept: "image/png,image/jpeg", onChange: async (e) => { const f = e.target.files?.[0]; if (!f)
                                            return; const fd = new FormData(); fd.append('file', f); try {
                                            await api_1.api.post('/logo', fd);
                                            reloadMeta();
                                            setS({ ...s, logo: true });
                                            toast('Logo uploaded', 'ok');
                                        }
                                        catch (er) {
                                            toast(er.message, 'bad');
                                        } } })] })] }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "OpenAI (generative AI)", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.Bot, { size: 16 }), style: { gridColumn: '1 / -1' }, children: [(0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", title: "How to switch it on:", children: "1) paste your OpenAI API key and Save \u00B7 2) Test connection (no case data is sent) and pick a model \u00B7 3) tick Enable and the authorisation box. Then use \u201CAI evidence review\u201D in the Match review. AI output is labelled as an interpretation, must cite the supplied evidence and can never make a compliance decision. The app works fully without it." }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginTop: 10 }, children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn", disabled: !ai.has_key || testing, onClick: async () => { setTesting(true); try {
                                            const r = await api_1.api.post('/ai/test');
                                            setModels(r.models);
                                            setAi(await api_1.api.get('/ai'));
                                            toast(`Connected — ${r.models.length} models available`, 'ok');
                                        }
                                        catch (e) {
                                            toast(e.message, 'bad');
                                        }
                                        finally {
                                            setTesting(false);
                                        } }, children: [testing ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : (0, jsx_runtime_1.jsx)(lucide_react_1.Check, { size: 15 }), "Test connection"] }), ai.last_test && (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: ["Last test ", (0, api_1.fmtDate)(ai.last_test.at), " \u00B7 ", ai.last_test.models, " models"] }), ai.last_live_success ? (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "ok", children: ["Last successful AI review ", (0, api_1.fmtDate)(ai.last_live_success)] }) : (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "outline", children: "No live AI review yet" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "grid g3", style: { marginTop: 12 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: ai.enabled, onChange: e => saveAi({ enabled: e.target.checked }) }), (0, jsx_runtime_1.jsx)("span", { children: "Enable OpenAI features" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: ai.authorised, onChange: e => saveAi({ authorised: e.target.checked }) }), (0, jsx_runtime_1.jsx)("span", { children: "I confirm organisational authorisation to send minimised case data to OpenAI" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: ai.send_customer_dob, onChange: e => saveAi({ send_customer_dob: e.target.checked }) }), (0, jsx_runtime_1.jsx)("span", { children: "Include customer date of birth (off = data minimisation)" })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Model", hint: models.length ? 'Models available to your key' : 'Run “Test connection” to list the models your key can use', children: models.length ? (0, jsx_runtime_1.jsx)("select", { className: "input", value: ai.model, onChange: e => saveAi({ model: e.target.value }), children: models.map(m => (0, jsx_runtime_1.jsx)("option", { children: m }, m)) })
                                                    : (0, jsx_runtime_1.jsx)("input", { className: "input", value: ai.model, onChange: e => setAi({ ...ai, model: e.target.value }), onBlur: () => saveAi({ model: ai.model }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "API key", hint: ai.has_key ? 'A key is stored (encrypted).' : 'Stored encrypted; never exported.', children: (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)("input", { className: "input", type: "password", value: key, onChange: e => setKey(e.target.value) }), (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: async () => { await api_1.api.put('/settings/secret/openai', { value: key }); setKey(''); setAi(await api_1.api.get('/ai')); toast(key ? 'Key stored' : 'Key removed', 'ok'); }, children: key ? 'Save' : 'Clear' })] }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Monthly spending limit (USD)", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "number", min: "0", step: "0.5", value: ai.monthly_limit_usd, onChange: e => setAi({ ...ai, monthly_limit_usd: e.target.value }), onBlur: () => saveAi({ monthly_limit_usd: Number(ai.monthly_limit_usd) }) }) }), (0, jsx_runtime_1.jsxs)("div", { className: "small", children: ["This month: ", (0, jsx_runtime_1.jsx)("b", { children: ai.usage.requests }), " request(s), ", ai.usage.input_tokens + ai.usage.output_tokens, " tokens, est. ", (0, jsx_runtime_1.jsxs)("b", { children: ["$", ai.usage.cost_usd.toFixed(4)] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: ["Cost estimates use the per-million-token prices configured here ($", ai.prices.input_per_million, " in / $", ai.prices.output_per_million, " out) \u2014 update them from your OpenAI price list."] })] })] })] })] })] });
}
function AuditTrail() {
    const [rows, setRows] = (0, react_1.useState)(null);
    const [v, setV] = (0, react_1.useState)(null);
    const { cases } = (0, App_1.useApp)();
    (0, react_1.useEffect)(() => { api_1.api.get('/audit?limit=2000').then(setRows); api_1.api.get('/audit/verify').then(setV); }, []);
    const refs = Object.fromEntries(cases.map(c => [c.id, c.ref]));
    const cols = [
        { key: 'id', label: '#', sort: r => r.id }, { key: 'ts', label: 'Time', render: r => (0, jsx_runtime_1.jsx)("span", { className: "small", children: (0, api_1.fmtDate)(r.ts) }) },
        { key: 'actor', label: 'Actor' }, { key: 'action', label: 'Action', render: r => (0, jsx_runtime_1.jsx)("span", { className: "mono", children: r.action }) },
        { key: 'case_id', label: 'Case', render: r => r.case_id ? (0, jsx_runtime_1.jsx)("span", { className: "mono small", children: refs[r.case_id] || `#${r.case_id} (deleted)` }) : '—' },
        { key: 'detail', label: 'Detail (identifiers only)', render: r => (0, jsx_runtime_1.jsx)("span", { className: "mono tiny", children: r.detail }) },
        { key: 'hash', label: 'Chain hash', render: r => (0, jsx_runtime_1.jsxs)("span", { className: "mono tiny", children: [r.hash.slice(0, 10), "\u2026"] }) },
    ];
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Audit trail", desc: "Append-only, tamper-evident log of every material action (keyed hash chain). Contains identifiers and action names only \u2014 no customer data.", actions: (0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: () => api_1.api.get('/audit/verify').then(setV), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ShieldCheck, { size: 15 }), "Verify chain"] }) }), v && (0, jsx_runtime_1.jsx)("div", { style: { marginBottom: 12 }, children: (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: v.ok ? 'ok' : 'bad', children: v.message }) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { pad: false, children: rows ? (0, jsx_runtime_1.jsx)(ui_1.DataTable, { rows: rows, cols: cols, maxHeight: "calc(100vh - 290px)" }) : (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) })] });
}
function Security() {
    const [s, setS] = (0, react_1.useState)(null);
    const [settings, setSettings] = (0, react_1.useState)(null);
    const [ret, setRet] = (0, react_1.useState)(null);
    const toast = (0, ui_1.useToast)();
    const load = () => { api_1.api.get('/security').then(setS); api_1.api.get('/settings').then(setSettings); };
    (0, react_1.useEffect)(() => { load(); }, []);
    if (!s || !settings)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading\u2026"] });
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Security & data protection", desc: "Security and privacy controls of this installation. Technical safeguards alone do not make a deployment GDPR- or AML-compliant." }), (0, jsx_runtime_1.jsxs)("div", { className: "grid g2", style: { alignItems: 'start' }, children: [(0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Protection in place", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.Lock, { size: 16 }), children: (0, jsx_runtime_1.jsxs)("dl", { className: "kv", children: [(0, jsx_runtime_1.jsx)("dt", { children: "Encryption at rest" }), (0, jsx_runtime_1.jsx)("dd", { children: "Fernet (AES-128-CBC + HMAC-SHA256) for profiles, report text, candidates, findings, notes, API keys and stored PDFs" }), (0, jsx_runtime_1.jsx)("dt", { children: "Key protection" }), (0, jsx_runtime_1.jsx)("dd", { children: s.encryption }), (0, jsx_runtime_1.jsx)("dt", { children: "Network exposure" }), (0, jsx_runtime_1.jsx)("dd", { children: s.bind }), (0, jsx_runtime_1.jsx)("dt", { children: "Audit trail" }), (0, jsx_runtime_1.jsxs)("dd", { children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: s.audit.ok ? 'ok' : 'bad', children: s.audit.ok ? 'Intact' : 'BROKEN' }), " ", s.audit.message] }), (0, jsx_runtime_1.jsx)("dt", { children: "PDF handling" }), (0, jsx_runtime_1.jsx)("dd", { children: "Size/page limits; extraction in an isolated, time-limited process; embedded instructions flagged and ignored" }), (0, jsx_runtime_1.jsx)("dt", { children: "External transfers" }), (0, jsx_runtime_1.jsx)("dd", { children: "Customer searches require confirmation of recipients and terms. Uploaded photos stay local." }), (0, jsx_runtime_1.jsx)("dt", { children: "Logging" }), (0, jsx_runtime_1.jsx)("dd", { children: "Audit records contain identifiers only; diagnostic exports are redacted" }), (0, jsx_runtime_1.jsx)("dt", { children: "Data folder" }), (0, jsx_runtime_1.jsx)("dd", { className: "mono small", children: s.data_dir })] }) }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Known limitations", children: [(0, jsx_runtime_1.jsx)("ul", { className: "list-plain small", children: s.limitations.map((l, i) => (0, jsx_runtime_1.jsx)("li", { children: l }, i)) }), (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", title: "Real customer data:", children: "must not be used until organisational approval, security assessment, licensing review and data-protection requirements have been completed." })] }), (0, jsx_runtime_1.jsx)(IdentityReview_1.ResolutionSettings, {}), (0, jsx_runtime_1.jsx)(FourEyes, {}), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Backups", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.HardDriveDownload, { size: 16 }), children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: async () => { try {
                                    const r = await api_1.api.post('/security/backup');
                                    toast('Backup created', 'ok');
                                    load();
                                    alert(r.note);
                                }
                                catch (e) {
                                    toast(e.message, 'bad');
                                } }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.HardDriveDownload, { size: 15 }), "Create backup now"] }), (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { marginTop: 10 }, children: [s.backups.map((b) => (0, jsx_runtime_1.jsxs)("div", { className: "small mono", children: [b.name, " \u00B7 ", (b.size / 1024).toFixed(0), " KB \u00B7 ", (0, api_1.fmtDate)(b.created)] }, b.name)), !s.backups.length && (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "No backups yet." })] }), (0, jsx_runtime_1.jsx)("p", { className: "tiny muted", children: "Restore: close the application and copy a backup over aml_intelligence.sqlite3 (and its .documents folder over documents) in the data folder. Backups are only readable by the same Windows user (key protection)." })] }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Retention & deletion", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Delete closed cases after (days, 0 = never)", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "number", min: "0", value: settings.retention_days_closed, onChange: e => setSettings({ ...settings, retention_days_closed: e.target.value }), onBlur: async () => { await api_1.api.put('/settings', { retention_days_closed: Number(settings.retention_days_closed) }); toast('Retention period saved', 'ok'); } }) }), (0, jsx_runtime_1.jsx)("button", { className: "btn", style: { marginTop: 8 }, onClick: async () => { try {
                                    setRet(await api_1.api.post('/security/retention/apply', {}));
                                }
                                catch (e) {
                                    toast(e.message, 'bad');
                                } }, children: "Preview retention deletion" }), ret && (0, jsx_runtime_1.jsx)(ui_1.Confirm, { title: "Apply retention", danger: true, confirmLabel: `Delete ${ret.would_delete.length} case(s)`, disabled: !ret.would_delete.length, onClose: () => setRet(null), onConfirm: async () => { const r = await api_1.api.post('/security/retention/apply', { confirm: 'DELETE' }); toast(`${r.deleted.length} case(s) deleted`, 'ok'); setRet(null); }, children: (0, jsx_runtime_1.jsx)("p", { children: ret.would_delete.length ? `These closed cases are older than the retention period and will be permanently deleted: ${ret.would_delete.join(', ')}` : 'No cases are due for deletion.' }) })] })] })] });
}
function Diagnostics() {
    const [d, setD] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => { api_1.api.get('/diagnostics').then(setD); }, []);
    if (!d)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Running diagnostics\u2026"] });
    const row = (k, v, ok) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: k }), (0, jsx_runtime_1.jsxs)("td", { children: [ok !== undefined && (0, jsx_runtime_1.jsx)("span", { className: `dot ${ok ? 'ok' : 'bad'}`, style: { marginRight: 6 } }), v] })] }, k);
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Diagnostics", desc: "Environment and health checks. The export is redacted: no customer data, names, keys or document content.", actions: (0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: () => (0, api_1.download)('/diagnostics/export'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Download, { size: 15 }), "Export redacted diagnostics"] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "grid g2", style: { alignItems: 'start' }, children: [(0, jsx_runtime_1.jsx)(SelfTest, {}), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Environment", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.Stethoscope, { size: 16 }), pad: false, children: (0, jsx_runtime_1.jsx)("table", { className: "tbl", children: (0, jsx_runtime_1.jsxs)("tbody", { children: [row('Application', d.version), row('Python', d.python), row('Platform', d.platform), row('SQLite', d.sqlite), row('Schema version', d.schema_version), row('Database integrity', d.db_integrity, d.db_integrity === 'ok'), row('Audit chain', d.audit.message, d.audit.ok), row('PDF engine', `PDFium ${d.pdfium}`), row('Local OCR', d.ocr.available ? `Tesseract (${(d.ocr.languages || []).join(', ')})` : d.ocr.message, d.ocr.available), row('Encryption', d.encryption)] }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Records", pad: false, children: (0, jsx_runtime_1.jsx)("table", { className: "tbl", children: (0, jsx_runtime_1.jsx)("tbody", { children: Object.entries(d.counts).map(([k, v]) => row(k, v)) }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Sanctions lists", pad: false, children: (0, jsx_runtime_1.jsx)("table", { className: "tbl", children: (0, jsx_runtime_1.jsx)("tbody", { children: Object.values(d.lists).map((l) => row(l.label, l.cached ? `${l.meta.count} records · ${l.age_hours} h old` : 'not downloaded', l.cached && !l.stale)) }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Research sources (last health check)", pad: false, children: (0, jsx_runtime_1.jsx)("table", { className: "tbl", children: (0, jsx_runtime_1.jsx)("tbody", { children: Object.keys(d.source_health).length === 0 ? row('—', 'No health check run yet (API Management)') :
                                    Object.entries(d.source_health).map(([k, v]) => row(k, `${v.status} ${v.error || ''}`, v.status === 'OK')) }) }) }), d.recent_failed_jobs.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Recent failed background jobs", style: { gridColumn: '1 / -1' }, children: d.recent_failed_jobs.map((j) => (0, jsx_runtime_1.jsxs)("div", { className: "small", children: [j.kind, ": ", j.error] }, j.id)) })] })] });
}
function FourEyes() {
    const [f, setF] = (0, react_1.useState)(null);
    const [n, setN] = (0, react_1.useState)({ name: '', pin: '' });
    const { reloadMeta, meta } = (0, App_1.useApp)();
    const toast = (0, ui_1.useToast)();
    (0, react_1.useEffect)(() => { api_1.api.get('/four-eyes').then(setF); }, []);
    if (!f)
        return null;
    const save = async (b) => { try {
        setF(await api_1.api.put('/four-eyes', { enabled: f.enabled, decisions: f.decisions, ...b }));
        reloadMeta();
        toast('Four-eyes settings saved', 'ok');
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    return (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Supervisor approval (four-eyes)", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.ShieldCheck, { size: 16 }), style: { gridColumn: '1 / -1' }, children: (0, jsx_runtime_1.jsxs)("div", { className: "grid g2", children: [(0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: f.enabled, onChange: e => save({ enabled: e.target.checked }) }), (0, jsx_runtime_1.jsxs)("span", { children: [(0, jsx_runtime_1.jsx)("b", { children: "Require supervisor approval" }), " for these analyst decisions:"] })] }), (0, jsx_runtime_1.jsx)("div", { className: "chip-select", children: Object.keys(meta.decisions).filter(d => d !== 'Pending Review').map(d => (0, jsx_runtime_1.jsx)("button", { className: `chip ${f.decisions.includes(d) ? 'on' : ''}`, onClick: () => save({ decisions: f.decisions.includes(d) ? f.decisions.filter((x) => x !== d) : [...f.decisions, d] }), children: d }, d)) }), (0, jsx_runtime_1.jsx)("p", { className: "tiny muted", children: "The supervisor approves or returns the decision in the Match review with their own PIN. The supervisor must be a different person from the analyst; every review is audited." }), (0, jsx_runtime_1.jsxs)("div", { className: "policy-box", children: [(0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: !!f.risk_based, onChange: e => save({ risk_based: e.target.checked }) }), (0, jsx_runtime_1.jsxs)("span", { children: [(0, jsx_runtime_1.jsx)("b", { children: "Risk-based review" }), " \u2014 spend reviewers\u2019 time where the risk is"] })] }), (0, jsx_runtime_1.jsxs)("ul", { className: "tiny", style: { margin: '4px 0 6px 18px', padding: 0 }, children: [(0, jsx_runtime_1.jsxs)("li", { children: ["Every decision on a ", (0, jsx_runtime_1.jsx)("b", { children: "high-risk" }), " customer goes to a supervisor."] }), (0, jsx_runtime_1.jsx)("li", { children: "The decisions selected above (other than False Positive) go to a supervisor for every customer." }), (0, jsx_runtime_1.jsxs)("li", { children: [(0, jsx_runtime_1.jsx)("b", { children: "False positives" }), " on other customers: a random quality sample of", (0, jsx_runtime_1.jsx)("input", { className: "input", type: "number", min: 0, max: 100, style: { width: 70, display: 'inline-block', margin: '0 6px' }, value: f.sample_rate ?? 10, onChange: e => setF({ ...f, sample_rate: e.target.value }), onBlur: () => save({ sample_rate: Number(f.sample_rate) }), disabled: !f.risk_based }), "%."] })] }), (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "The customer risk level is set by a reviewer on each case, with a reason. The reason why each decision went to review is shown with the decision and recorded in the audit trail." })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsx)("h4", { children: "Authorised supervisors" }), f.supervisors.length === 0 && (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "None yet." }), f.supervisors.map((x) => (0, jsx_runtime_1.jsxs)("div", { className: "row small", children: [(0, jsx_runtime_1.jsx)("b", { children: x.name }), (0, jsx_runtime_1.jsxs)("span", { className: "muted", children: ["added ", (0, api_1.fmtDate)(x.added_at)] }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: async () => { setF({ ...f, supervisors: await api_1.api.del(`/supervisors?name=${encodeURIComponent(x.name)}`) }); }, children: "Remove" })] }, x.name)), (0, jsx_runtime_1.jsxs)("form", { className: "row nowrap", onSubmit: async (e) => { e.preventDefault(); try {
                                const l = await api_1.api.post('/supervisors', n);
                                setF({ ...f, supervisors: l });
                                setN({ name: '', pin: '' });
                                toast('Supervisor added', 'ok');
                            }
                            catch (er) {
                                toast(er.message, 'bad');
                            } }, children: [(0, jsx_runtime_1.jsx)("input", { className: "input", placeholder: "Supervisor name", value: n.name, onChange: e => setN({ ...n, name: e.target.value }) }), (0, jsx_runtime_1.jsx)("input", { className: "input", type: "password", placeholder: "PIN (min. 6)", value: n.pin, onChange: e => setN({ ...n, pin: e.target.value }), autoComplete: "new-password" }), (0, jsx_runtime_1.jsx)("button", { className: "btn", disabled: !n.name || n.pin.length < 6, children: "Add" })] }), (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "PINs are stored only as salted PBKDF2 hashes. Five wrong attempts lock the supervisor for 10 minutes." })] })] }) });
}
function SelfTest() {
    const [job, setJob] = (0, react_1.useState)(null);
    const [last, setLast] = (0, react_1.useState)(null);
    const toast = (0, ui_1.useToast)();
    const { reloadMeta } = (0, App_1.useApp)();
    (0, react_1.useEffect)(() => { api_1.api.get('/selftest/last').then(setLast); }, []);
    const run = async () => { try {
        const j = await api_1.api.post('/selftest');
        setJob(j);
        const d = await (0, api_1.waitJob)(j.id, setJob);
        if (d.result)
            setLast(d.result);
        reloadMeta();
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    const ok = last?.at ? [...Object.values(last.lists || {}), ...Object.values(last.research || {})].filter((v) => v.ok).length : 0;
    const total = last?.at ? Object.keys(last.lists || {}).length + Object.keys(last.research || {}).length : 0;
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Live self-test", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.Stethoscope, { size: 16 }), style: { gridColumn: '1 / -1' }, actions: (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: run, disabled: job && ['queued', 'running'].includes(job.status), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.RefreshCw, { size: 15 }), "Run live self-test"] }), children: [(0, jsx_runtime_1.jsx)("p", { className: "small muted", style: { marginTop: 0 }, children: "Downloads every official sanctions list, queries every enabled research source with the neutral term \u201CUnited Nations\u201D, checks the OpenAI key (if stored), the XM logo and OCR. No customer data is sent. Takes 1\u20133 minutes." }), job && (0, jsx_runtime_1.jsx)(ui_1.JobPanel, { job: job, onCancel: () => api_1.api.post(`/jobs/${job.id}/cancel`) }), !job && last?.at && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: ok === total ? 'ok' : 'warn', children: ["Last run ", (0, api_1.fmtDate)(last.at), ": ", ok, "/", total, " live sources working", last.openai ? ` · OpenAI ${last.openai.ok ? 'OK' : 'failed'}` : '', "."] })] });
}

},
"pages/Cases":function(require,exports,module){
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.Users = exports.FolderOpen = void 0;
exports.ProfileView = ProfileView;
exports.ActiveCases = ActiveCases;
exports.CaseWorkspace = CaseWorkspace;
exports.CustomerDatabase = CustomerDatabase;
exports.CaseManagement = CaseManagement;
const jsx_runtime_1 = require("react/jsx-runtime");
const IdentityReview_1 = require("pages/IdentityReview");
const react_1 = __importStar(require("react"));
const lucide_react_1 = require("lucide-react");
Object.defineProperty(exports, "FolderOpen", { enumerable: true, get: function () { return lucide_react_1.FolderOpen; } });
Object.defineProperty(exports, "Users", { enumerable: true, get: function () { return lucide_react_1.Users; } });
const api_1 = require("api");
const App_1 = require("App");
const ui_1 = require("ui");
const auth_1 = require("auth");
const today = () => new Date().toISOString().slice(0, 10);
const workCols = [
    { key: 'assignee', label: 'Owner', render: r => r.assignee || (0, jsx_runtime_1.jsx)("span", { className: "muted small", children: "Unassigned" }), sort: r => r.assignee || '~' },
    { key: 'risk_level', label: 'Risk', render: r => r.risk_level ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: ui_1.RISK_TONE[r.risk_level], children: r.risk_level }) : (0, jsx_runtime_1.jsx)("span", { className: "muted small", children: "Not set" }), sort: r => ({ High: 0, Medium: 1, Low: 2 }[r.risk_level] ?? 3) },
    { key: 'target_date', label: 'Target', render: r => r.target_date ? (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: [(0, api_1.fmtDay)(r.target_date), r.target_date < today() && r.status !== 'Closed' && (0, jsx_runtime_1.jsx)(ui_1.StatusBadge, { status: "risk", children: "Missed" })] }) : '—', sort: r => r.target_date || '9999' },
];
const LABELS = {
    full_name: 'Full legal name', first_name: 'First name', middle_name: 'Middle name', last_name: 'Last name', aliases: 'Aliases', maiden_name: 'Maiden name',
    birth_country: 'Country of birth', father_name: 'Father’s name', mother_name: 'Mother’s name', employment_history: 'Employment history',
    dob: 'Date of birth', place_of_birth: 'Place of birth', nationalities: 'Nationality', residence_country: 'Residence / address country', gender: 'Gender',
    occupation: 'Occupation', employer: 'Employer', address: 'Address', customer_ref: 'Customer reference', id_numbers: 'Identification', additional_info: 'Additional information',
    trading_names: 'Trading names', registration_number: 'Registration number', lei: 'LEI', incorporation_date: 'Incorporation date', jurisdiction: 'Jurisdiction',
    business_activity: 'Business activity', directors: 'Directors', shareholders: 'Shareholders', ubos: 'UBOs', subject_type: 'Subject type',
};
const fmtVal = (v) => Array.isArray(v) ? v.map(x => typeof x === 'object' ? `${x.type}: ${x.number}` : x).join('; ') : String(v);
function ProfileView({ profile }) {
    return (0, jsx_runtime_1.jsx)("dl", { className: "kv", children: Object.entries(profile).filter(([k]) => k !== 'subject_type').map(([k, v]) => (0, jsx_runtime_1.jsxs)(react_1.default.Fragment, { children: [(0, jsx_runtime_1.jsx)("dt", { children: LABELS[k] || k }), (0, jsx_runtime_1.jsx)("dd", { children: fmtVal(v) })] }, k)) });
}
function ActiveCases() {
    const { cases, setActiveCase } = (0, App_1.useApp)();
    const [who, setWho] = (0, react_1.useState)('all');
    const [me, setMe] = (0, react_1.useState)('');
    (0, react_1.useEffect)(() => { api_1.api.get('/work').then(w => setMe(w.me)).catch(() => { }); }, []);
    const open = cases.filter(c => c.status !== 'Closed');
    const rows = open.filter(c => who === 'all' || (who === 'mine' ? c.assignee?.toLowerCase() === me.toLowerCase() : !c.assignee));
    const cols = [
        { key: 'ref', label: 'Case', render: r => (0, jsx_runtime_1.jsx)("span", { className: "mono", children: r.ref }) },
        { key: 'name', label: 'Customer', render: r => (0, jsx_runtime_1.jsx)("b", { children: r.profile.full_name }), sort: r => r.profile.full_name },
        { key: 'status', label: 'Status', render: r => (0, jsx_runtime_1.jsx)(ui_1.StatusBadge, { status: (0, ui_1.caseStatus)(r.status), children: r.status }) },
        ...workCols,
        { key: 'candidate_count', label: 'Hits', sort: r => r.candidate_count },
        { key: 'review_due', label: 'Review due', render: r => (0, api_1.fmtDay)(r.review_due) },
        { key: 'updated_at', label: 'Last activity', render: r => (0, api_1.fmtDate)(r.updated_at) },
        { key: 'demo', label: '', render: r => r.is_demo ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "DEMO" }) : null },
    ];
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Cases", desc: "Open investigations with their owner, risk level and the team's internal target date.", actions: (0, jsx_runtime_1.jsx)("button", { className: "btn primary", onClick: () => (0, App_1.go)('new'), children: "New case" }) }), (0, jsx_runtime_1.jsx)("div", { className: "chip-select", style: { marginBottom: 10 }, children: [['all', `All open (${open.length})`], ['mine', `Mine (${open.filter(c => me && c.assignee?.toLowerCase() === me.toLowerCase()).length})`], ['none', `Unassigned (${open.filter(c => !c.assignee).length})`]].map(([k, l]) => (0, jsx_runtime_1.jsx)("button", { className: `chip ${who === k ? 'on' : ''}`, onClick: () => setWho(k), children: l }, k)) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { pad: false, children: (0, jsx_runtime_1.jsx)(ui_1.DataTable, { rows: rows, cols: cols, onRow: r => { setActiveCase(r.id); (0, App_1.go)(`case/${r.id}`); }, empty: "No cases here." }) })] });
}
function CaseWorkspace({ id }) {
    const [c, setC] = (0, react_1.useState)(null);
    const [audit, setAudit] = (0, react_1.useState)([]);
    const [edit, setEdit] = (0, react_1.useState)(false);
    const [del, setDel] = (0, react_1.useState)(false);
    const [closing, closeForm] = (0, react_1.useState)(false);
    const [note, setNote] = (0, react_1.useState)('');
    const [loadError, issue] = (0, react_1.useState)('');
    const [confirmRef, setConfirmRef] = (0, react_1.useState)('');
    const [task, setTask] = (0, react_1.useState)({ title: '', due: '' });
    const [summary, setSummary] = (0, react_1.useState)(null);
    const openSummary = async () => { try {
        setSummary(await api_1.api.get(`/cases/${id}/summary`));
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    const { reloadCases, meta } = (0, App_1.useApp)();
    const toast = (0, ui_1.useToast)();
    const load = () => { api_1.api.get(`/cases/${id}`).then(x => { setC(x); issue(''); }).catch(e => issue(e.message)); api_1.api.get(`/cases/${id}/audit`).then(setAudit).catch(e => toast(e.message, "bad")); };
    (0, react_1.useEffect)(() => { if (id)
        load(); }, [id]);
    if (!id)
        return (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: "No case selected" });
    if (!c)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading case\u2026"] });
    const patch = async (b) => { try {
        setC(await api_1.api.patch(`/cases/${id}`, b));
        reloadCases();
        closeForm(false);
        setNote('');
        toast('Case updated', 'ok');
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    const lastSanctions = c.runs.find((r) => r.kind === 'sanctions');
    const pendingK = c.candidates.filter((k) => !k.review.complete);
    const matches = c.candidates.filter((k) => (k.resolution?.queue || k.review.group) === 'matches').sort((a, b) => a.triage.rank - b.triage.rank || a.seq - b.seq);
    const count = (g) => c.candidates.filter((k) => (k.resolution?.queue || k.review.group) === g).length;
    const outstanding = pendingK.find((k) => (k.resolution?.queue || k.review.group) === 'matches') || pendingK[0];
    const outstandingTasks = c.tasks.filter((t) => !t.done).length;
    const next = c.status === 'Closed' ? null :
        !c.candidates.length ? { text: c.documents.length ? 'No records extracted. Check the original and add any missed records.' : 'Upload a screening report to compare identities.', label: 'Screening reports', to: 'analysis/' + id } :
            outstanding ? (matches.some((k) => !k.review.complete)
                ? { text: matches.filter((k) => !k.review.complete).length + ' potential matches to investigate. Check the original identifiers.', label: 'Review matches', to: 'match/' + id }
                : { text: count('followup') + ' unresolved records. Check priority alerts or request missing evidence for a group.', label: 'Review other checks', to: 'match/' + id + '?queue=followup' }) :
                outstandingTasks ? { text: 'Finish the outstanding follow-up tasks.', label: 'View tasks', to: '#tasks' } :
                    lastSanctions && !lastSanctions.complete ? { text: 'The last sanctions check is incomplete.', label: 'Review check', to: 'sanctions/' + id } :
                        { text: 'Check all required research and approvals, export the report and set the status to Closed.', label: 'Open reports', to: 'reports?case=' + id };
    const steps = [
        ['Customer', 'Profile saved', 'case/' + id], ['Screening', c.documents.length + (c.documents.length === 1 ? ' report' : ' reports'), 'analysis/' + id],
        ['Review', (c.candidates.length - pendingK.length) + ' of ' + c.candidates.length + ' resolved', 'match/' + id],
        ['Sanctions', lastSanctions ? (lastSanctions.complete ? 'Run complete' : 'Incomplete') : 'Not run', 'sanctions/' + id],
        ['Report', c.status === 'Closed' ? 'Case closed' : 'View exports', 'reports?case=' + id]
    ];
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row", children: [c.profile.full_name, " ", (0, jsx_runtime_1.jsx)("span", { className: "mono muted", style: { fontSize: 14 }, children: c.ref }), (0, jsx_runtime_1.jsx)(ui_1.StatusBadge, { status: (0, ui_1.caseStatus)(c.status), children: c.status }), c.risk_level && (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: ui_1.RISK_TONE[c.risk_level], children: [c.risk_level, " risk"] }), c.is_demo && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "DEMO \u2014 fictional" })] }), desc: `${c.subject_type === 'corporate' ? 'Corporate entity' : 'Individual'} · opened ${(0, api_1.fmtDate)(c.created_at)} by ${c.created_by}`, actions: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("select", { className: "input", style: { width: 190 }, value: c.status, onChange: e => e.target.value === 'Closed' ? closeForm(true) : patch({ status: e.target.value }), "aria-label": "Case status", children: meta.case_statuses.map((s) => (0, jsx_runtime_1.jsx)("option", { children: s }, s)) }), (0, jsx_runtime_1.jsx)("input", { type: "date", className: "input", style: { width: 160 }, value: c.review_due || '', onChange: e => patch({ review_due: e.target.value }), "aria-label": "Review due date", title: "Next review date" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: openSummary, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileText, { size: 16 }), "Case summary"] })] }) }), closing && (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: 'Complete ' + c.ref, onClose: () => closeForm(false), footer: (0, jsx_runtime_1.jsx)("button", { className: "btn primary", disabled: !!pendingK.length || (!c.candidates.length && note.trim().length < 20), onClick: () => patch({ status: 'Closed', closure_note: note }), children: "Confirm completion" }), children: [(0, jsx_runtime_1.jsx)("p", { children: "Verify the evidence and required checks, finish outstanding tasks and save your report before closing." }), pendingK.length > 0 && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "warn", children: [pendingK.length, " records still need a decision or approval."] }), !c.candidates.length && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: "No records were detected. Verify the original report and document why there are no records to review. An empty extraction is not clearance." }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Completion note", required: !c.candidates.length, hint: !c.candidates.length ? 'Give at least 20 characters and cite the original source.' : undefined, children: (0, jsx_runtime_1.jsx)("textarea", { className: "input", value: note, onChange: e => setNote(e.target.value) }) })] }), summary && (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: `Case summary — ${c.ref}`, wide: true, onClose: () => setSummary(null), footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("span", { className: "tiny muted", style: { marginRight: 'auto' }, children: "Suggested outcomes are for review; the analyst\u2019s decisions are shown separately." }), (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: async () => { try {
                                await navigator.clipboard.writeText(summary.text);
                                toast('Summary copied — paste it into your case system', 'ok');
                            }
                            catch {
                                toast('Select the text and copy it with Ctrl+C', 'warn');
                            } }, children: "Copy text" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", onClick: () => (0, api_1.download)(`/cases/${id}/summary.pdf`, `Case_summary_${c.ref}.pdf`), children: "Download PDF" })] }), children: [summary.open_points.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", title: "Open points:", children: summary.open_points.join(' · ') }), (0, jsx_runtime_1.jsx)("pre", { className: "summary-text", children: summary.text })] }), !c.candidates.length && !!c.documents.length && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: "Review all pages. Record any missed identities. If there are genuinely no results, choose Closed and explain your review." }), c.is_demo && c.profile.customer_ref === 'DEMO-PRACTICE-02' && (0, jsx_runtime_1.jsxs)("div", { className: "next-action", children: [(0, jsx_runtime_1.jsx)("b", { children: "Fictional exercise" }), " Compare the name, birth date and passport on page 1. Cite your evidence and decide. Return here to export the report and close the case."] }), next && (0, jsx_runtime_1.jsxs)("div", { className: "next-step", children: [(0, jsx_runtime_1.jsx)("b", { children: "Next step" }), (0, jsx_runtime_1.jsx)("span", { children: next.text }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: () => next.to === '#tasks' ? document.getElementById('tasks')?.scrollIntoView({ block: 'center' }) : (0, App_1.go)(next.to), children: [next.label, (0, jsx_runtime_1.jsx)(lucide_react_1.ArrowRight, { size: 15 })] })] }), (0, jsx_runtime_1.jsx)("div", { className: "case-steps card", children: steps.map(([title, value, link], i) => (0, jsx_runtime_1.jsxs)("button", { onClick: () => (0, App_1.go)(link), children: [(0, jsx_runtime_1.jsxs)("span", { children: [i + 1, " \u00B7 ", title] }), (0, jsx_runtime_1.jsx)("b", { children: value })] }, link)) }), (0, jsx_runtime_1.jsxs)("div", { className: "case-layout", children: [(0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Matches", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.UserSearch, { size: 16 }), children: [matches.length === 0 && (0, jsx_runtime_1.jsx)("p", { children: "No positive or possible matches to show. Check outstanding records before closing." }), matches.slice(0, 6).map((k) => (0, jsx_runtime_1.jsxs)("button", { className: "tool-link", onClick: () => (0, App_1.go)('match/' + id + '?c=' + k.id), children: [(0, jsx_runtime_1.jsx)("strong", { children: k.name }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: k.review.complete ? 'bad' : 'warn', children: k.resolution?.code === 'inconclusive' ? 'Name lead' : k.resolution?.label || k.review.label }), (0, jsx_runtime_1.jsx)(lucide_react_1.ArrowRight, { size: 14 })] }, k.id)), (0, jsx_runtime_1.jsxs)("div", { className: "row case-links", children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => (0, App_1.go)('match/' + id), children: ["Matches (", matches.length, ")"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => (0, App_1.go)('match/' + id + '?queue=followup'), children: ["Other checks (", count('followup'), ")"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => (0, App_1.go)('match/' + id + '?queue=excluded'), children: ["Excluded (", count('excluded'), ")"] })] })] }), (0, jsx_runtime_1.jsx)(IdentityReview_1.CaseCheck, { c: c, refresh: load }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Further checks", children: (0, jsx_runtime_1.jsx)("div", { className: "row", children: Object.entries({ criteria: 'Client criteria', pep: 'PEP & associates', adverse: 'Adverse media', corporate: 'Corporate research', evidence: 'Evidence (' + c.findings.length + ')' }).map(([k, l]) => (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => (0, App_1.go)(k + '/' + id), children: l }, k)) }) }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Customer profile", actions: (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => setEdit(true), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Pencil, { size: 14 }), "Edit"] }), children: [(0, jsx_runtime_1.jsx)(ProfileView, { profile: c.profile }), (0, jsx_runtime_1.jsx)("p", { className: "tiny muted", style: { marginBottom: 0 }, children: "Editing the profile re-runs every identity comparison; previous analyst decisions are kept unchanged in the history." })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 14 }, children: [(0, jsx_runtime_1.jsx)(WorkCard, { c: c, onChanged: x => { setC(x); reloadCases(); } }), (0, jsx_runtime_1.jsx)("div", { id: "tasks" }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Follow-up tasks", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.ListChecks, { size: 16 }), children: (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [c.tasks.length === 0 && (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "No tasks." }), c.tasks.map((t) => (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: t.done, onChange: async (e) => { await api_1.api.patch(`/cases/${id}/tasks/${t.id}`, { done: e.target.checked }); load(); } }), (0, jsx_runtime_1.jsxs)("span", { style: { textDecoration: t.done ? 'line-through' : undefined }, children: [t.title, t.due && (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: [" \u00B7 due ", (0, api_1.fmtDay)(t.due)] })] })] }, t.id)), (0, jsx_runtime_1.jsxs)("form", { className: "row nowrap", onSubmit: async (e) => { e.preventDefault(); try {
                                                await api_1.api.post(`/cases/${id}/tasks`, task);
                                                setTask({ title: '', due: '' });
                                                load();
                                            }
                                            catch (er) {
                                                toast(er.message, 'bad');
                                            } }, children: [(0, jsx_runtime_1.jsx)("input", { className: "input", placeholder: "New task", value: task.title, onChange: e => setTask({ ...task, title: e.target.value }) }), (0, jsx_runtime_1.jsx)("input", { className: "input", type: "date", style: { width: 150 }, value: task.due, onChange: e => setTask({ ...task, due: e.target.value }), "aria-label": "Due date" }), (0, jsx_runtime_1.jsx)("button", { className: "btn", disabled: !task.title.trim(), children: "Add" })] })] }) }), c.completions?.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Completion notes", children: c.completions.map((n, i) => (0, jsx_runtime_1.jsxs)("p", { children: [(0, jsx_runtime_1.jsxs)("b", { children: [n.by, " \u00B7 ", (0, api_1.fmtDate)(n.at)] }), " ", n.note] }, i)) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Case timeline", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.CalendarClock, { size: 16 }), children: (0, jsx_runtime_1.jsx)("div", { className: "timeline", style: { maxHeight: 380, overflow: 'auto' }, children: audit.slice(0, 60).map(a => (0, jsx_runtime_1.jsxs)("div", { className: "t", children: [(0, jsx_runtime_1.jsxs)("div", { className: "small", children: [(0, jsx_runtime_1.jsx)("b", { children: a.action.split('_').join(' ').split('.').join(' · ') }), " \u00B7 ", a.actor] }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: (0, api_1.fmtDate)(a.ts) })] }, a.id)) }) }), (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: () => (0, App_1.go)(`reports?case=${id}`), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileText, { size: 15 }), "Generate report"] }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn danger", onClick: () => setDel(true), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 15 }), "Delete case"] })] })] })] }), edit && (0, jsx_runtime_1.jsx)(EditProfile, { c: c, onClose: () => setEdit(false), onSaved: x => { setC(x); setEdit(false); reloadCases(); toast('Profile saved; comparisons recalculated', 'ok'); } }), del && (0, jsx_runtime_1.jsxs)(ui_1.Confirm, { title: `Delete case ${c.ref}?`, danger: true, confirmLabel: "Delete permanently", disabled: confirmRef !== c.ref, onClose: () => setDel(false), onConfirm: async () => { try {
                    await api_1.api.del(`/cases/${id}?confirm=${encodeURIComponent(confirmRef)}`);
                    await reloadCases();
                    toast('Case deleted', 'ok');
                    (0, App_1.go)('cases');
                }
                catch (e) {
                    toast(e.message, 'bad');
                } }, children: [(0, jsx_runtime_1.jsx)("p", { children: "This permanently deletes the case, its stored reports, candidates, decisions and evidence. The deletion itself is recorded in the audit trail." }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: `Type ${c.ref} to confirm`, children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: confirmRef, onChange: e => setConfirmRef(e.target.value) }) })] })] });
}
// Owner, internal target date and customer risk level. The risk level drives the risk-based review policy, so a reviewer sets it, with a reason.
function WorkCard({ c, onChanged }) {
    const toast = (0, ui_1.useToast)();
    const { auth } = (0, auth_1.useAuth)();
    const [team, setTeam] = (0, react_1.useState)([]);
    const [risk, setRisk] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => { api_1.api.get('/team').then(setTeam).catch(() => { }); }, []);
    const names = Array.from(new Set([...team.map(t => t.name), ...(c.assignee ? [c.assignee] : [])]));
    const work = async (b) => { try {
        onChanged(await api_1.api.patch(`/cases/${c.id}/work`, b));
        toast('Saved', 'ok');
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    const canRisk = (0, auth_1.roleAtLeast)(auth.user, 'Reviewer');
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Ownership and risk", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.Gauge, { size: 16 }), children: [(0, jsx_runtime_1.jsxs)("div", { className: "grid g2", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Owner", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: c.assignee || '', onChange: e => work({ assignee: e.target.value || null, expected_assignee: c.assignee || null }), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Unassigned" }), names.map(n => (0, jsx_runtime_1.jsx)("option", { children: n }, n))] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Internal target date", hint: "Your team's target, not a legal deadline.", children: (0, jsx_runtime_1.jsx)("input", { type: "date", className: "input", value: c.target_date || '', onChange: e => work({ target_date: e.target.value || null }) }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginTop: 6 }, children: [(0, jsx_runtime_1.jsx)("span", { className: "small", children: "Customer risk level:" }), c.risk_level ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: ui_1.RISK_TONE[c.risk_level], children: c.risk_level }) : (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "Not set" }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), canRisk ? (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => setRisk({ level: c.risk_level || '', reason: '' }), children: "Change\u2026" }) : (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "Set by a reviewer" })] }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: "With the risk-based review policy on, every decision on a high-risk customer goes to a second person." }), risk && (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: "Customer risk level", onClose: () => setRisk(null), footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => setRisk(null), children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", disabled: risk.reason.trim().length < 10, onClick: async () => {
                                try {
                                    onChanged(await api_1.api.put(`/cases/${c.id}/risk`, { risk_level: risk.level || null, reason: risk.reason }));
                                    setRisk(null);
                                    toast('Risk level saved', 'ok');
                                }
                                catch (e) {
                                    toast(e.message, 'bad');
                                }
                            }, children: "Save" })] }), children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Risk level", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: risk.level, onChange: e => setRisk({ ...risk, level: e.target.value }), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Not set" }), (0, jsx_runtime_1.jsx)("option", { children: "Low" }), (0, jsx_runtime_1.jsx)("option", { children: "Medium" }), (0, jsx_runtime_1.jsx)("option", { children: "High" })] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Reason", required: true, hint: "For example: PEP relative, high-risk country, EDD completed. Kept encrypted with the case.", children: (0, jsx_runtime_1.jsx)("textarea", { className: "input", value: risk.reason, onChange: e => setRisk({ ...risk, reason: e.target.value }) }) })] })] });
}
function EditProfile({ c, onClose, onSaved }) {
    const keys = c.subject_type === 'corporate'
        ? ['full_name', 'trading_names', 'aliases', 'registration_number', 'lei', 'incorporation_date', 'jurisdiction', 'residence_country', 'address', 'business_activity', 'directors', 'shareholders', 'ubos', 'customer_ref', 'additional_info']
        : ['full_name', 'first_name', 'middle_name', 'last_name', 'aliases', 'maiden_name', 'dob', 'place_of_birth', 'birth_country', 'father_name', 'mother_name', 'employment_history', 'nationalities', 'residence_country', 'gender', 'occupation', 'employer', 'address', 'customer_ref', 'additional_info'];
    const [p, setP] = (0, react_1.useState)({ ...c.profile });
    const [err, setErr] = (0, react_1.useState)('');
    return (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: "Edit customer profile", wide: true, onClose: onClose, footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: onClose, children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", onClick: async () => { try {
                        onSaved(await api_1.api.put(`/cases/${c.id}/profile`, p));
                    }
                    catch (e) {
                        setErr(e.message);
                    } }, children: "Save & recalculate" })] }), children: [(0, jsx_runtime_1.jsx)("div", { className: "grid g2", children: keys.map(k => (0, jsx_runtime_1.jsx)(ui_1.Field, { label: LABELS[k], required: k === 'full_name', children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: typeof p[k] === 'string' ? p[k] : p[k] ? fmtVal(p[k]) : '', disabled: Array.isArray(p[k]), onChange: e => setP({ ...p, [k]: e.target.value }) }) }, k)) }), err && (0, jsx_runtime_1.jsx)("div", { style: { marginTop: 10 }, children: (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: err }) })] });
}
function CustomerDatabase() {
    const { cases, setActiveCase } = (0, App_1.useApp)();
    const [showDemo, setShowDemo] = (0, react_1.useState)(true);
    const rows = (0, react_1.useMemo)(() => cases.filter(c => showDemo || !c.is_demo).map(c => ({ id: c.id, ...c, name: c.profile.full_name })), [cases, showDemo]);
    const dupNames = (0, react_1.useMemo)(() => { const m = {}; rows.forEach(r => { const k = r.name.toLowerCase().replace(/\s+/g, ' '); m[k] = (m[k] || 0) + 1; }); return m; }, [rows]);
    const cols = [
        { key: 'name', label: 'Customer', render: r => (0, jsx_runtime_1.jsxs)("span", { className: "row", children: [(0, jsx_runtime_1.jsx)("b", { children: r.name }), dupNames[r.name.toLowerCase().replace(/\s+/g, ' ')] > 1 && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "warn", children: "Possible duplicate" }), r.is_demo && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "DEMO" })] }) },
        { key: 'subject_type', label: 'Type' },
        { key: 'dob', label: 'DOB / incorporation', render: r => r.profile.dob || r.profile.incorporation_date || '—' },
        { key: 'nat', label: 'Nationality / jurisdiction', render: r => r.profile.nationalities || r.profile.jurisdiction || '—' },
        { key: 'cref', label: 'Customer ref', render: r => r.profile.customer_ref || '—' },
        { key: 'ref', label: 'Case', render: r => (0, jsx_runtime_1.jsx)("span", { className: "mono", children: r.ref }) },
        { key: 'status', label: 'Status', render: r => (0, jsx_runtime_1.jsx)(ui_1.Badge, { children: r.status }) },
    ];
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Customers & register", desc: "The customer register (your KYC records, imported from the back office) and every customer with a case. Demonstration data is clearly separated.", actions: (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: showDemo, onChange: e => setShowDemo(e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "Show demonstration data" })] }) }), (0, jsx_runtime_1.jsx)(RegisterCard, {}), (0, jsx_runtime_1.jsx)("h3", { style: { margin: '16px 0 8px' }, children: "Customers with a case" }), (0, jsx_runtime_1.jsx)(ui_1.Card, { pad: false, children: (0, jsx_runtime_1.jsx)(ui_1.DataTable, { rows: rows, cols: cols, onRow: r => { setActiveCase(r.id); (0, App_1.go)(`case/${r.id}`); }, placeholder: "Search name, reference, nationality\u2026", empty: "No customers yet." }) })] });
}
function RegisterCard() {
    const toast = (0, ui_1.useToast)();
    const { auth } = (0, auth_1.useAuth)();
    const [sum, setSum] = (0, react_1.useState)(null);
    const [res, setRes] = (0, react_1.useState)(null);
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [acct, setAcct] = (0, react_1.useState)('');
    const [found, setFound] = (0, react_1.useState)(null);
    const load = () => api_1.api.get('/register').then(setSum).catch(() => { });
    (0, react_1.useEffect)(() => { load(); }, []);
    const admin = (0, auth_1.roleAtLeast)(auth.user, 'Admin');
    return (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Customer register", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.Users, { size: 16 }), children: (0, jsx_runtime_1.jsxs)("div", { className: "grid", style: { gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 16 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsx)("div", { className: "small", children: sum ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("b", { children: sum.count.toLocaleString() }), " customer record(s)", sum.last_import && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u00B7 last import ", (0, api_1.fmtDate)(sum.last_import)] })] }) : (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: "Import a CSV or Excel export from your back office. Needed columns: an account / customer number and a name. Also read when present: date of birth, nationality, country, occupation, employer, address, ID number, customer type and risk rating. Records are stored encrypted on this computer and never sent anywhere. Use fictional data until your organisation has approved this." }), admin ? (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsxs)("label", { className: "btn", children: [busy ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : (0, jsx_runtime_1.jsx)(lucide_react_1.Upload, { size: 15 }), "Import CSV / Excel", (0, jsx_runtime_1.jsx)("input", { type: "file", accept: ".csv,.txt,.xlsx", hidden: true, disabled: busy, onChange: async (e) => {
                                                const f = e.target.files?.[0];
                                                e.target.value = '';
                                                if (!f)
                                                    return;
                                                setBusy(true);
                                                try {
                                                    const fd = new FormData();
                                                    fd.append('file', f);
                                                    const r = await api_1.api.post('/register/import', fd);
                                                    setRes(r);
                                                    setSum(r.summary);
                                                    toast(`${r.added} added, ${r.updated} updated, ${r.rejected} rejected`, r.rejected ? 'warn' : 'ok');
                                                }
                                                catch (er) {
                                                    toast(er.message, 'bad');
                                                }
                                                finally {
                                                    setBusy(false);
                                                }
                                            } })] }), sum?.count > 0 && (0, jsx_runtime_1.jsxs)("button", { className: "btn ghost danger", onClick: async () => { if (!confirm('Delete every record in the customer register? Cases are not affected.'))
                                        return; setSum(await api_1.api.del('/register')); toast('Register emptied', 'ok'); }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 14 }), "Empty register"] })] }) : (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "An administrator imports the register." }), res && (0, jsx_runtime_1.jsxs)("div", { className: "small", children: [res.rejected > 0 && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: Object.entries(res.rejection_reasons).map(([k, v]) => `${v} row(s): ${k}`).join(' · ') }), (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: ["Columns: ", res.columns.map((x) => `${x.header} → ${x.field || 'ignored'}`).join(' · ')] })] })] }), (0, jsx_runtime_1.jsxs)("form", { className: "col", onSubmit: async (e) => { e.preventDefault(); try {
                        setFound(await api_1.api.get(`/register/lookup?account=${encodeURIComponent(acct)}`));
                    }
                    catch (er) {
                        toast(er.message, 'bad');
                    } }, children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Look up a customer by account number", children: (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)("input", { className: "input", value: acct, onChange: e => setAcct(e.target.value), placeholder: "e.g. ACC-0001" }), (0, jsx_runtime_1.jsx)("button", { className: "btn", disabled: acct.trim().length < 2, children: "Find" })] }) }), found && (found.found ? (0, jsx_runtime_1.jsxs)("div", { className: "small", children: [(0, jsx_runtime_1.jsx)(ProfileView, { profile: found.profile }), found.risk_level && (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: ui_1.RISK_TONE[found.risk_level], children: ["Register risk: ", found.risk_level] }), (0, jsx_runtime_1.jsx)("div", { className: "row", style: { marginTop: 6 }, children: (0, jsx_runtime_1.jsx)("button", { type: "button", className: "btn sm primary", onClick: () => { sessionStorage.setItem('register-profile', JSON.stringify(found)); (0, App_1.go)('new'); }, children: "Start a new investigation for this customer" }) })] })
                            : (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "No customer with this number in the register." }))] })] }) });
}
function CaseManagement() {
    const { cases, setActiveCase, meta } = (0, App_1.useApp)();
    const [status, setStatus] = (0, react_1.useState)('');
    const [tasks, setTasks] = (0, react_1.useState)([]);
    (0, react_1.useEffect)(() => { api_1.api.get('/tasks').then(setTasks); }, []);
    const rows = cases.filter(c => !status || c.status === status);
    const cols = [
        { key: 'ref', label: 'Case', render: r => (0, jsx_runtime_1.jsx)("span", { className: "mono", children: r.ref }) },
        { key: 'name', label: 'Customer', render: r => (0, jsx_runtime_1.jsxs)("span", { className: "row", children: [(0, jsx_runtime_1.jsx)("b", { children: r.profile.full_name }), r.is_demo && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "DEMO" })] }), sort: r => r.profile.full_name },
        { key: 'status', label: 'Status', render: r => (0, jsx_runtime_1.jsx)(ui_1.StatusBadge, { status: (0, ui_1.caseStatus)(r.status), children: r.status }) },
        ...workCols,
        { key: 'candidate_count', label: 'Hits', sort: r => r.candidate_count },
        { key: 'review_due', label: 'Review due', render: r => (0, jsx_runtime_1.jsxs)("span", { className: r.review_due && r.review_due < new Date().toISOString().slice(0, 10) ? 'row' : '', children: [(0, api_1.fmtDay)(r.review_due), r.review_due && r.review_due < new Date().toISOString().slice(0, 10) && r.status !== 'Closed' && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "bad", children: "Overdue" })] }) },
        { key: 'created_by', label: 'Opened by' }, { key: 'updated_at', label: 'Last activity', render: r => (0, api_1.fmtDate)(r.updated_at) },
    ];
    const counts = meta.case_statuses.map((s) => [s, cases.filter(c => c.status === s).length]);
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Case management", desc: "All investigations, statuses, review deadlines and follow-up tasks." }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginBottom: 12 }, children: [(0, jsx_runtime_1.jsxs)("button", { className: `chip ${!status ? 'on' : ''}`, onClick: () => setStatus(''), children: ["All (", cases.length, ")"] }), counts.map(([s, n]) => (0, jsx_runtime_1.jsxs)("button", { className: `chip ${status === s ? 'on' : ''}`, onClick: () => setStatus(s), children: [s, " (", n, ")"] }, s))] }), (0, jsx_runtime_1.jsxs)("div", { className: "grid", style: { gridTemplateColumns: 'minmax(0, 3fr) minmax(280px, 1fr)', alignItems: 'start' }, children: [(0, jsx_runtime_1.jsx)(ui_1.Card, { pad: false, children: (0, jsx_runtime_1.jsx)(ui_1.DataTable, { rows: rows, cols: cols, onRow: r => { setActiveCase(r.id); (0, App_1.go)(`case/${r.id}`); } }) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Open tasks", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.CheckSquare, { size: 16 }), children: (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [tasks.filter(t => !t.done).length === 0 && (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "No open tasks." }), tasks.filter(t => !t.done).map(t => (0, jsx_runtime_1.jsxs)("div", { className: "cand", onClick: () => { setActiveCase(t.case_id); (0, App_1.go)(`case/${t.case_id}`); }, children: [(0, jsx_runtime_1.jsx)("div", { children: t.title }), (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [(0, jsx_runtime_1.jsx)("span", { className: "mono", children: t.case_ref }), t.due && ` · due ${(0, api_1.fmtDay)(t.due)}`] })] }, t.id))] }) })] })] });
}

},
"pages/CriteriaCheck":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = CriteriaCheck;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const App_1 = require("App");
const ui_1 = require("ui");
const disclosure_1 = require("disclosure");
const MatchCenter_1 = require("pages/MatchCenter");
const TONE = { 'Matches': 'ok', 'Does not match': 'bad', 'Insufficient information': 'warn' };
const ICON = { 'Matches': lucide_react_1.CheckCircle2, 'Does not match': lucide_react_1.XCircle, 'Insufficient information': lucide_react_1.HelpCircle };
const EXAMPLE = `At least 3 years of experience in AML compliance
Holds a CySEC advanced certificate
Must not be a politically exposed person
Annual turnover above EUR 1 million`;
const webLink = (url, quote) => `${url}#:~:text=${encodeURIComponent(quote.split(/\s+/).slice(0, 10).join(' '))}`;
function CriteriaCheck({ id }) {
    const [c, setC] = (0, react_1.useState)(null);
    const [criteria, setCriteria] = (0, react_1.useState)('');
    const [docs, setDocs] = (0, react_1.useState)([]);
    const [urls, setUrls] = (0, react_1.useState)('');
    const [withFindings, setWithFindings] = (0, react_1.useState)(false);
    const [useAi, setUseAi] = (0, react_1.useState)(false);
    const [job, setJob] = (0, react_1.useState)(null);
    const [runId, setRunId] = (0, react_1.useState)(null);
    const [view, setView] = (0, react_1.useState)(null);
    const fileRef = (0, react_1.useRef)(null);
    const { meta } = (0, App_1.useApp)();
    const toast = (0, ui_1.useToast)();
    const disclose = (0, disclosure_1.useDisclose)();
    const load = async () => {
        if (!id)
            return;
        const x = await api_1.api.get(`/cases/${id}`);
        setC(x);
        setDocs(d => d.length ? d.filter(i => x.documents.some((y) => y.id === i)) : x.documents.map((y) => y.id));
        const last = x.runs.find((r) => r.kind === 'criteria');
        if (last) {
            setRunId(r => r ?? last.id);
            setCriteria(t => t || last.criteria_text);
        }
    };
    (0, react_1.useEffect)(() => { setC(null); setRunId(null); setCriteria(''); setDocs([]); load(); }, [id]);
    if (!id)
        return (0, jsx_runtime_1.jsx)(App_1.NeedCase, { page: "criteria" });
    if (!c)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading\u2026"] });
    const runs = c.runs.filter((r) => r.kind === 'criteria');
    const run = runs.find((r) => r.id === runId);
    const busy = job && ['queued', 'running'].includes(job.status);
    const upload = async (files) => {
        const fd = new FormData();
        files.forEach(f => fd.append('files', f));
        fd.append('ocr_enabled', 'true');
        try {
            const j = await api_1.api.post(`/cases/${id}/documents`, fd);
            setJob(j);
            await (0, api_1.waitJob)(j.id, setJob);
            setDocs([]);
            await load();
        }
        catch (e) {
            toast(e.message, 'bad');
        }
    };
    const start = async () => {
        try {
            const ulist = urls.split(/\s+/).filter(Boolean);
            let did;
            if (ulist.length || useAi || withFindings) { // nothing leaves the server otherwise — the documents are read locally
                const d = await disclose('criteria', id, { urls: ulist, include_findings: withFindings, use_ai: useAi, criteria });
                if (!d)
                    return;
                did = d;
            }
            const j = await api_1.api.post(`/cases/${id}/criteria`, { criteria, document_ids: docs, urls: ulist, include_findings: withFindings, use_ai: useAi, disclosure_id: did });
            setJob(j);
            const d = await (0, api_1.waitJob)(j.id, setJob);
            if (d.status === 'completed') {
                await load();
                setRunId(d.result.run_id);
                toast('Criteria check complete', 'ok');
            }
            else if (d.error)
                toast(d.error, 'bad');
        }
        catch (e) {
            toast(e.message, 'bad');
        }
    };
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ListChecks, { size: 20 }), "Client criteria check"] }), desc: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["Write the client's requirements in plain language. Each one is checked against the PDF(s) and web pages and marked ", (0, jsx_runtime_1.jsx)("b", { children: "Matches" }), ", ", (0, jsx_runtime_1.jsx)("b", { children: "Does not match" }), " or ", (0, jsx_runtime_1.jsx)("b", { children: "Insufficient information" }), " \u2014 always with the quote and its page or link so you can verify it."] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "grid", style: { gridTemplateColumns: 'minmax(320px, 1fr) minmax(0, 2.2fr)', alignItems: 'start' }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 14 }, children: [(0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "1 \u00B7 Client criteria", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "One requirement per line", hint: "Numbers are compared exactly (e.g. \u201Cfive years\u201D \u2265 \u201C3 years\u201D). Vague wording such as \u201Cexperienced\u201D is flagged as missing the figure.", children: (0, jsx_runtime_1.jsx)("textarea", { className: "input", style: { minHeight: 150 }, value: criteria, onChange: e => setCriteria(e.target.value), placeholder: EXAMPLE }) }), !criteria && (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => setCriteria(EXAMPLE), children: "Insert example" })] }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "2 \u00B7 Evidence", children: (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsx)("h4", { children: "PDF documents in this case" }), c.documents.map((d) => (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: docs.includes(d.id), onChange: e => setDocs(e.target.checked ? [...docs, d.id] : docs.filter(x => x !== d.id)) }), (0, jsx_runtime_1.jsxs)("span", { className: "small", children: [d.filename, " ", (0, jsx_runtime_1.jsxs)("span", { className: "muted", children: ["\u00B7 ", d.page_count, " pages"] })] })] }, d.id)), !c.documents.length && (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "No PDFs yet." }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", style: { alignSelf: 'flex-start' }, onClick: () => fileRef.current?.click(), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileUp, { size: 14 }), "Upload PDF"] }), (0, jsx_runtime_1.jsx)("input", { ref: fileRef, type: "file", hidden: true, multiple: true, accept: ".pdf,application/pdf", onChange: e => { upload(Array.from(e.target.files || [])); e.target.value = ''; } }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Web pages (optional, one URL per line)", hint: "Fetched from your PC; only the page is downloaded \u2014 nothing about the client is sent.", children: (0, jsx_runtime_1.jsx)("textarea", { className: "input", style: { minHeight: 70 }, value: urls, onChange: e => setUrls(e.target.value), placeholder: "https://www.example.com/about-us" }) }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: withFindings, onChange: e => setWithFindings(e.target.checked) }), (0, jsx_runtime_1.jsxs)("span", { className: "small", children: ["Also read the web sources already recorded in this case (", c.findings.filter((f) => f.url && !f.is_simulated).length, ")"] })] }), (0, jsx_runtime_1.jsxs)("label", { className: "check", title: meta.ai?.enabled ? '' : 'Enable OpenAI in Application Settings', children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: useAi, disabled: !meta.ai?.enabled, onChange: e => setUseAi(e.target.checked) }), (0, jsx_runtime_1.jsxs)("span", { className: "small", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Bot, { size: 13 }), " Use OpenAI for wording-based criteria", !meta.ai?.enabled && (0, jsx_runtime_1.jsx)("span", { className: "muted", children: " (off \u2014 enable in Settings)" }), ". Its answers are kept only if the quote it cites is found in the source."] })] })] }) }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", disabled: !criteria.trim() || (!docs.length && !urls.trim() && !withFindings) || busy, onClick: start, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.PlayCircle, { size: 16 }), "Check criteria"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 12 }, children: [job && (0, jsx_runtime_1.jsx)(ui_1.JobPanel, { job: job, onCancel: () => api_1.api.post(`/jobs/${job.id}/cancel`) }), !run ? (0, jsx_runtime_1.jsx)(ui_1.Card, { children: (0, jsx_runtime_1.jsx)(ui_1.Empty, { icon: (0, jsx_runtime_1.jsx)(lucide_react_1.ListChecks, { size: 30 }), title: "No criteria check yet", children: "Enter criteria, choose the evidence and press \u201CCheck criteria\u201D." }) }) : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [runs.length > 1 && (0, jsx_runtime_1.jsx)("select", { className: "input", style: { maxWidth: 260 }, value: runId ?? '', onChange: e => setRunId(Number(e.target.value)), "aria-label": "Previous checks", children: runs.map((r) => (0, jsx_runtime_1.jsxs)("option", { value: r.id, children: ["Check of ", (0, api_1.fmtDate)(r.finished_at)] }, r.id)) }), (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: [run.passages_searched, " passages searched", run.used_ai ? ' · OpenAI assisted' : ' · rule-based'] }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: () => (0, api_1.download)(`/cases/${id}/criteria/${run.id}/dashboard.html`), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Download, { size: 15 }), "Export HTML dashboard"] })] }), (0, jsx_runtime_1.jsx)("div", { className: "grid g3", children: ['Matches', 'Does not match', 'Insufficient information'].map(v => {
                                            const I = ICON[v];
                                            return (0, jsx_runtime_1.jsxs)("div", { className: "metric", style: { cursor: 'default' }, children: [(0, jsx_runtime_1.jsxs)("span", { className: "label", children: [(0, jsx_runtime_1.jsx)(I, { size: 15 }), v] }), (0, jsx_runtime_1.jsx)("span", { className: "value", children: run.summary[v] })] }, v);
                                        }) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { pad: false, children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { style: { width: '24%' }, children: "Criterion" }), (0, jsx_runtime_1.jsx)("th", { style: { width: '15%' }, children: "Result" }), (0, jsx_runtime_1.jsx)("th", { children: "Explanation" }), (0, jsx_runtime_1.jsx)("th", { style: { width: '32%' }, children: "Evidence \u2014 click to verify" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: run.results.map((r) => {
                                                        const I = ICON[r.verdict];
                                                        return (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("b", { className: "small", children: r.criterion.text }) }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: TONE[r.verdict], children: [(0, jsx_runtime_1.jsx)(I, { size: 12 }), r.verdict] }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", style: { marginTop: 3 }, children: r.method === 'ai' ? 'AI + verified quote' : 'Rule-based' })] }), (0, jsx_runtime_1.jsxs)("td", { className: "small", children: [r.explanation, r.disagreement && (0, jsx_runtime_1.jsx)("div", { className: "tiny", style: { color: 'var(--warn)', marginTop: 4 }, children: r.disagreement })] }), (0, jsx_runtime_1.jsx)("td", { children: r.citations.length === 0 ? (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "No source passage" }) : r.citations.map((x, i) => (0, jsx_runtime_1.jsxs)("div", { className: "small", style: { borderLeft: '3px solid #f0c36a', paddingLeft: 8, marginBottom: 6 }, children: ["\u201C", x.quote, "\u201D", (0, jsx_runtime_1.jsxs)("div", { children: [x.kind === 'pdf'
                                                                                        ? (0, jsx_runtime_1.jsxs)("button", { className: "pg", onClick: () => setView({ doc: c.documents.find((d) => d.id === x.document_id), page: x.page, text: x.quote }), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileText, { size: 11 }), (0, jsx_runtime_1.jsxs)("b", { children: ["p.", x.page] }), (0, jsx_runtime_1.jsx)("span", { className: "ellipsis", style: { maxWidth: 220 }, children: x.document })] })
                                                                                        : (0, jsx_runtime_1.jsxs)("a", { className: "pg", href: webLink(x.url, x.quote), target: "_blank", rel: "noopener noreferrer", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Globe, { size: 11 }), (0, jsx_runtime_1.jsx)("span", { className: "ellipsis", style: { maxWidth: 240 }, children: x.title || x.url }), (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 10 })] }), x.note && (0, jsx_runtime_1.jsxs)("span", { className: "tiny muted", children: [" ", x.note] }), !x.verified && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "bad", children: "unverified" })] })] }, i)) })] }, r.criterion.id);
                                                    }) })] }) }), (0, jsx_runtime_1.jsxs)("details", { className: "section", children: [(0, jsx_runtime_1.jsxs)("summary", { children: ["Sources searched (", run.sources.length, ")"] }), (0, jsx_runtime_1.jsx)("div", { className: "inner", children: run.sources.map((s, i) => (0, jsx_runtime_1.jsxs)("div", { className: "small", children: [s.kind === 'web' ? (0, jsx_runtime_1.jsx)(lucide_react_1.Globe, { size: 12 }) : (0, jsx_runtime_1.jsx)(lucide_react_1.FileText, { size: 12 }), " ", s.label, " \u2014 ", (0, jsx_runtime_1.jsx)("span", { className: "muted", children: s.status })] }, i)) })] }), (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", children: "\u201CMatches\u201D and \u201CDoes not match\u201D are shown only when the quoted text was found in the cited source. Everything else is \u201CInsufficient information\u201D \u2014 missing evidence is never treated as a pass or a fail." })] })] })] }), view && view.doc && (0, jsx_runtime_1.jsx)(ui_1.Modal, { title: `${view.doc.filename} — page ${view.page}`, wide: true, onClose: () => setView(null), children: (0, jsx_runtime_1.jsx)(MatchCenter_1.PageViewer, { caseId: id, doc: view.doc, page: view.page, text: view.text, setPage: p => setView({ ...view, page: p, text: undefined }), candPages: [] }) })] });
}

},
"pages/Dashboard":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = Dashboard;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const App_1 = require("App");
const ui_1 = require("ui");
function Dashboard() {
    const [d, setD] = (0, react_1.useState)(null);
    const [open, setOpen] = (0, react_1.useState)(null);
    const { reloadCases, setActiveCase, meta, reloadMeta } = (0, App_1.useApp)();
    const toast = (0, ui_1.useToast)();
    const [loadingDemo, setLoadingDemo] = (0, react_1.useState)(false);
    const load = () => api_1.api.get('/dashboard').then(setD);
    const [news, setNews] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => { load(); api_1.api.get('/news/overview').then(setNews).catch(() => setNews(null)); }, []);
    if (!d)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading dashboard\u2026"] });
    const loadDemo = async () => {
        setLoadingDemo(true);
        try {
            const r = await api_1.api.post('/demo/load');
            await reloadCases();
            await reloadMeta();
            setActiveCase(r.case_id);
            toast('Fictional demonstration case loaded', 'ok');
            (0, App_1.go)(`match/${r.case_id}`);
        }
        catch (e) {
            toast(e.message, 'bad');
        }
        finally {
            setLoadingDemo(false);
        }
    };
    const metrics = [
        { key: 'active', label: 'Active investigations', icon: lucide_react_1.FolderOpen, items: d.active_cases, sub: 'Open, in review, awaiting info or escalated' },
        { key: 'pending', label: 'Pending reviews', icon: lucide_react_1.Hourglass, items: d.pending_reviews, sub: 'Candidates without an analyst decision' },
        { key: 'confirmed', label: 'Positive matches', icon: lucide_react_1.UserCheck, items: d.confirmed, sub: 'Analyst decision: Positive Match' },
        { key: 'possible', label: 'Possible matches', icon: lucide_react_1.HelpCircle, items: d.possible, sub: 'Evidence or analyst review points to a possible identity' },
        { key: 'excluded', label: 'Excluded matches', icon: lucide_react_1.XCircle, items: d.excluded, sub: 'Analyst decision: False Positive' },
        { key: 'escalated', label: 'Escalated', icon: lucide_react_1.AlertTriangle, items: d.escalated, sub: 'Awaiting additional review' },
        { key: 'awaiting', label: 'Awaiting information', icon: lucide_react_1.CircleDashed, items: d.awaiting, sub: 'Cases waiting for customer / KYC input' },
        { key: 'approval', label: 'Awaiting supervisor approval', icon: lucide_react_1.UserCheck, items: d.awaiting_approval || [], sub: 'Four-eyes review pending' },
        { key: 'reviews', label: 'Upcoming review dates', icon: lucide_react_1.CalendarClock, items: d.upcoming_reviews, sub: 'Due within 60 days (incl. overdue)' },
    ];
    const lists = Object.values(d.lists);
    const listsOk = lists.filter(l => l.cached && !l.stale).length;
    const sel = metrics.find(m => m.key === open);
    const openItem = (it) => {
        if (it.candidate_id) {
            setActiveCase(it.case_id);
            (0, App_1.go)(`match/${it.case_id}?c=${it.candidate_id}`);
        }
        else {
            setActiveCase(it.id ?? it.case_id);
            (0, App_1.go)(`case/${it.id ?? it.case_id}`);
        }
    };
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Dashboard", desc: "Operational overview. Counts reflect analyst decisions and case status \u2014 never automated clearance.", actions: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: loadDemo, disabled: loadingDemo, children: [loadingDemo ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : (0, jsx_runtime_1.jsx)(lucide_react_1.PlayCircle, { size: 16 }), meta.demo_loaded ? 'Resume fictional case' : 'Load practice case'] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: () => (0, App_1.go)('new'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.PlusCircle, { size: 16 }), "New case"] })] }) }), d.active_cases.length === 0 && (0, jsx_runtime_1.jsx)("div", { style: { marginBottom: 14 }, children: (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", title: "Getting started.", children: "Create a new investigation, or load the fictional practice case to see the complete workflow (works offline)." }) }), (0, jsx_runtime_1.jsx)("div", { className: "grid", style: { marginBottom: 14, gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }, children: metrics.map(m => (0, jsx_runtime_1.jsxs)("button", { className: "metric", onClick: () => setOpen(open === m.key ? null : m.key), "aria-expanded": open === m.key, children: [(0, jsx_runtime_1.jsxs)("span", { className: "label", children: [(0, jsx_runtime_1.jsx)(m.icon, { size: 15 }), m.label] }), (0, jsx_runtime_1.jsx)("span", { className: "value", children: m.items.length }), (0, jsx_runtime_1.jsx)("span", { className: "sub", children: m.sub })] }, m.key)) }), sel && (0, jsx_runtime_1.jsx)(ui_1.Card, { title: sel.label, actions: (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => setOpen(null), children: "Close" }), pad: false, style: { marginBottom: 14 }, children: sel.items.length === 0 ? (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: "Nothing here" }) :
                    (0, jsx_runtime_1.jsx)("table", { className: "tbl", children: (0, jsx_runtime_1.jsx)("tbody", { children: sel.items.map((it, i) => (0, jsx_runtime_1.jsxs)("tr", { className: "clickable", onClick: () => openItem(it), children: [(0, jsx_runtime_1.jsx)("td", { className: "mono", children: it.case_ref || it.ref }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("b", { children: it.name }) }), (0, jsx_runtime_1.jsx)("td", { children: it.review_due ? (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: it.overdue ? 'bad' : 'warn', children: [it.overdue ? 'Overdue ' : 'Due ', (0, api_1.fmtDay)(it.review_due)] }) : it.status ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { children: it.status }) : (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "info", children: "Open in Match review" }) }), (0, jsx_runtime_1.jsx)("td", { children: it.is_demo && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "DEMO" }) })] }, i)) }) }) }), news && (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Regulatory change", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.CalendarClock, { size: 16 }), style: { marginBottom: 14 }, children: [[['ofac', 'OFAC sanctions news'], ['regulators', 'Seven regulators']].map(([scope, label]) => {
                        const c = news.counts_by_scope[scope];
                        return (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { gap: 14, marginBottom: 6 }, children: [(0, jsx_runtime_1.jsx)("b", { style: { width: 170 }, children: label }), [['new', 'New since my last review'], ['mine', 'Assigned to me'], ['awaiting', 'Awaiting review'], ['overdue', 'Overdue'], ...(scope === 'regulators' ? [['applicability', 'Applicability to confirm']] : [])].map(([k, l]) => (0, jsx_runtime_1.jsxs)("button", { className: "btn ghost sm", onClick: () => { localStorage.setItem(`news-view-${scope}`, k); (0, App_1.go)(scope); }, children: [(0, jsx_runtime_1.jsx)("b", { style: { fontSize: 16 }, children: c[k] }), (0, jsx_runtime_1.jsx)("span", { className: "small", children: l })] }, k)), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => (0, App_1.go)(scope), children: "Open" })] }, scope);
                    }), (0, jsx_runtime_1.jsx)("div", { className: "row", style: { marginTop: 4 }, children: (0, jsx_runtime_1.jsxs)("span", { className: "small", children: [(0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "ok", children: [news.sources.filter((s) => s.channel_status.kind === 'live').length, " live"] }), " ", (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "warn", children: [news.sources.filter((s) => s.channel_status.kind === 'unavailable').length, " unavailable (publisher refuses)"] }), " ", (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "bad", children: [news.sources.filter((s) => s.channel_status.kind === 'failing').length, " failing"] }), " ", (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "info", children: [news.sources.filter((s) => s.channel_status.kind === 'unverified').length, " not yet verified"] }), " channels"] }) }), news.alerts.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", title: `${news.alerts.length} channel(s) failing or stale — the last successful data is still shown.`, children: "See Source Catalogue \u2192 Coverage for the reasons." })] }), (0, jsx_runtime_1.jsxs)("div", { className: "grid g3", children: [(0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Recent investigations", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.FolderOpen, { size: 16 }), pad: false, children: d.recent.length === 0 ? (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: "No investigations yet" }) :
                            (0, jsx_runtime_1.jsx)("table", { className: "tbl", children: (0, jsx_runtime_1.jsx)("tbody", { children: d.recent.map((c) => (0, jsx_runtime_1.jsxs)("tr", { className: "clickable", onClick: () => openItem(c), children: [(0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("b", { children: c.name }), " ", c.is_demo && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "DEMO" })] }), (0, jsx_runtime_1.jsx)("div", { className: "small muted mono", children: c.ref })] }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { children: c.status }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: (0, api_1.fmtDate)(c.updated_at) })] })] }, c.id)) }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Evidence quality", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.ShieldCheck, { size: 16 }), children: (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 12 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.CheckCircle2, { size: 16, color: "var(--ok)" }), (0, jsx_runtime_1.jsx)("b", { children: d.findings.verified }), (0, jsx_runtime_1.jsx)("span", { children: "verified original sources" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.AlertTriangle, { size: 16, color: "var(--warn)" }), (0, jsx_runtime_1.jsx)("b", { children: d.findings.unverified }), (0, jsx_runtime_1.jsx)("span", { children: "unverified leads (snippets, secondary, inaccessible)" })] }), (0, jsx_runtime_1.jsx)("div", { className: "divider" }), (0, jsx_runtime_1.jsx)("h4", { children: "Review policy" }), (0, jsx_runtime_1.jsx)("p", { className: "small muted", children: "Possible matches need investigation. Positive matches require an analyst\u2019s decision and any required approval." })] }) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Screening source availability", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.ShieldAlert, { size: 16 }), actions: (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => (0, App_1.go)('api'), children: "Manage" }), children: (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 8 }, children: [lists.map(l => (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)("span", { className: `dot ${!l.cached ? 'bad' : l.stale ? 'warn' : 'ok'}` }), (0, jsx_runtime_1.jsx)("span", { className: "ellipsis", style: { flex: 1 }, children: l.label }), (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: !l.cached ? 'Not downloaded' : l.stale ? `Stale (${l.age_hours} h)` : `${l.meta.count.toLocaleString()} records` })] }, l.key)), listsOk < lists.length && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "warn", children: [lists.length - listsOk, " official list(s) not current. Screening against them will be reported as incomplete \u2014 never as clear."] }), (0, jsx_runtime_1.jsx)("div", { className: "divider" }), (0, jsx_runtime_1.jsx)("h4", { children: "Public research API health" }), Object.keys(d.api).length === 0 ? (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "Not checked yet \u2014 run a health check in API Management." }) :
                                    Object.entries(d.api).slice(0, 8).map(([k, v]) => (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap small", children: [(0, jsx_runtime_1.jsx)("span", { className: `dot ${(0, ui_1.sourceTone)(v.status)}` }), (0, jsx_runtime_1.jsx)("span", { className: "ellipsis", style: { flex: 1 }, children: k }), (0, jsx_runtime_1.jsx)("span", { className: "muted", children: v.status })] }, k))] }) })] })] });
}

},
"pages/Evidence":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = Evidence;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const App_1 = require("App");
const ui_1 = require("ui");
const MatchCenter_1 = require("pages/MatchCenter");
function Evidence({ id }) {
    const [c, setC] = (0, react_1.useState)(null);
    const [sel, setSel] = (0, react_1.useState)(null);
    const [add, setAdd] = (0, react_1.useState)(false);
    const [vf, setVf] = (0, react_1.useState)('');
    const { meta } = (0, App_1.useApp)();
    const load = () => id && api_1.api.get(`/cases/${id}`).then(x => { setC(x); if (sel)
        setSel(x.findings.find((f) => f.id === sel.id) || null); });
    (0, react_1.useEffect)(() => { load(); }, [id]);
    if (!id)
        return (0, jsx_runtime_1.jsx)(App_1.NeedCase, { page: "evidence" });
    if (!c)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading\u2026"] });
    const cname = (kid) => kid ? `#${c.candidates.find((k) => k.id === kid)?.seq ?? '?'} ${c.candidates.find((k) => k.id === kid)?.name ?? '(superseded)'}` : 'Case-level';
    const rows = c.findings.filter((f) => !vf || f.verification === vf);
    const cols = [
        { key: 'title', label: 'Source title', render: f => (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [f.is_simulated && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "SIMULATED" }), (0, jsx_runtime_1.jsx)("b", { children: f.title })] }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: f.publisher || f.source })] }) },
        { key: 'candidate', label: 'Candidate', render: f => (0, jsx_runtime_1.jsx)("span", { className: "small", children: cname(f.candidate_id) }), sort: f => cname(f.candidate_id) },
        { key: 'published_at', label: 'Published', render: f => (0, jsx_runtime_1.jsx)("span", { className: "small", children: f.published_at || '—' }) },
        { key: 'retrieved_at', label: 'Retrieved', render: f => (0, jsx_runtime_1.jsx)("span", { className: "small", children: (0, api_1.fmtDate)(f.retrieved_at) }) },
        { key: 'source_type', label: 'Type', render: f => (0, jsx_runtime_1.jsx)("span", { className: "small", children: f.source_type }) },
        { key: 'verification', label: 'Verification', render: f => (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: api_1.VERIF_TONE[f.verification], children: f.verification }) },
        { key: 'url', label: '', render: f => f.url ? (0, jsx_runtime_1.jsx)("a", { href: f.url, target: "_blank", rel: "noopener noreferrer", onClick: e => e.stopPropagation(), className: "btn sm", children: (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 13 }) }) : null },
    ];
    const counts = meta.verification.map((v) => [v, c.findings.filter((f) => f.verification === v).length]);
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Evidence & sources", desc: "Every external finding with provenance: title, publisher, URL, dates, query, extract, candidate association and verification status.", actions: (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: () => setAdd(true), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FilePlus2, { size: 16 }), "Record evidence manually"] }) }), (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "info", children: ["A search result alone is not verified evidence. Mark a finding as ", (0, jsx_runtime_1.jsx)("b", { children: "Verified original source" }), " only after opening and reading the original publication."] }), (0, jsx_runtime_1.jsxs)("div", { className: "chip-select", style: { margin: '12px 0' }, children: [(0, jsx_runtime_1.jsxs)("button", { className: `chip ${!vf ? 'on' : ''}`, onClick: () => setVf(''), children: ["All (", c.findings.length, ")"] }), counts.map(([v, n]) => (0, jsx_runtime_1.jsxs)("button", { className: `chip ${vf === v ? 'on' : ''}`, onClick: () => setVf(v), children: [v, " (", n, ")"] }, v))] }), (0, jsx_runtime_1.jsxs)("div", { className: "grid", style: { gridTemplateColumns: sel ? 'minmax(0, 3fr) minmax(360px, 2fr)' : '1fr', alignItems: 'start' }, children: [(0, jsx_runtime_1.jsx)(ui_1.Card, { pad: false, children: (0, jsx_runtime_1.jsx)(ui_1.DataTable, { rows: rows, cols: cols, onRow: setSel, selected: sel?.id, empty: "No external evidence recorded." }) }), sel && (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsx)(MatchCenter_1.FindingCard, { f: sel, caseId: id, verification: meta.verification, onChanged: load, showCandidate: cname(sel.candidate_id) }, sel.id + sel.updated_at), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Provenance & history", children: [(0, jsx_runtime_1.jsxs)("div", { className: "small", children: [(0, jsx_runtime_1.jsx)("b", { children: "Search query:" }), " ", (0, jsx_runtime_1.jsx)("span", { className: "mono", children: sel.query || '—' })] }), (sel.provenance || []).map((p, i) => (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [p.source, " \u00B7 ", (0, api_1.fmtDate)(p.retrieved_at), " \u00B7 ", p.query] }, i)), (sel.history || []).length > 0 && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("div", { className: "divider" }), sel.history.map((h, i) => (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [(0, api_1.fmtDate)(h.ts), " ", h.by, ": was \u201C", h.verification, "\u201D", h.comment ? ` — ${h.comment}` : ''] }, i))] }), (0, jsx_runtime_1.jsx)("div", { className: "divider" }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Associated candidate", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: sel.candidate_id || '', onChange: async (e) => { await api_1.api.patch(`/cases/${id}/findings/${sel.id}`, { candidate_id: e.target.value ? Number(e.target.value) : null }); load(); }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Case-level (no candidate)" }), c.candidates.map((k) => (0, jsx_runtime_1.jsxs)("option", { value: k.id, children: ["#", k.seq, " ", k.name] }, k.id))] }) })] })] })] }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Screening report documents", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.FileText, { size: 16 }), style: { marginTop: 14 }, pad: false, children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "File" }), (0, jsx_runtime_1.jsx)("th", { children: "Pages" }), (0, jsx_runtime_1.jsx)("th", { children: "Imported" }), (0, jsx_runtime_1.jsx)("th", { children: "SHA-256" }), (0, jsx_runtime_1.jsx)("th", {})] }) }), (0, jsx_runtime_1.jsxs)("tbody", { children: [c.documents.map((d) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: d.filename }), (0, jsx_runtime_1.jsx)("td", { children: d.page_count }), (0, jsx_runtime_1.jsx)("td", { children: (0, api_1.fmtDate)(d.uploaded_at) }), (0, jsx_runtime_1.jsx)("td", { className: "mono tiny", children: d.sha256 }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("a", { className: "btn sm", href: (0, api_1.fileUrl)(`/cases/${id}/documents/${d.id}/file`), target: "_blank", rel: "noreferrer", children: "Open" }) })] }, d.id)), !c.documents.length && (0, jsx_runtime_1.jsx)("tr", { children: (0, jsx_runtime_1.jsx)("td", { colSpan: 5, className: "muted small", children: "No documents." }) })] })] }) }), add && (0, jsx_runtime_1.jsx)(AddEvidence, { c: c, verification: meta.verification, onClose: () => setAdd(false), onDone: () => { setAdd(false); load(); } })] });
}
function AddEvidence({ c, verification, onClose, onDone }) {
    const [f, setF] = (0, react_1.useState)({ verification: 'Unverified claim', source_type: 'News article' });
    const [err, setErr] = (0, react_1.useState)('');
    const toast = (0, ui_1.useToast)();
    const set = (k, v) => setF({ ...f, [k]: v });
    return (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: "Record evidence manually", wide: true, onClose: onClose, footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: onClose, children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", disabled: !f.title, onClick: async () => { try {
                        await api_1.api.post(`/cases/${c.id}/findings`, { ...f, candidate_id: f.candidate_id ? Number(f.candidate_id) : null });
                        toast('Evidence recorded', 'ok');
                        onDone();
                    }
                    catch (e) {
                        setErr(e.message);
                    } }, children: "Save" })] }), children: [(0, jsx_runtime_1.jsxs)("div", { className: "grid g2", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Original source title", required: true, style: { gridColumn: '1 / -1' }, children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.title || '', onChange: e => set('title', e.target.value) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Original URL", hint: "http(s) only", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.url || '', onChange: e => set('url', e.target.value) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Publisher", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.publisher || '', onChange: e => set('publisher', e.target.value) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Publication date", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "date", value: f.published_at || '', onChange: e => set('published_at', e.target.value) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Source type", children: (0, jsx_runtime_1.jsx)("select", { className: "input", value: f.source_type, onChange: e => set('source_type', e.target.value), children: ['News article', 'Official / regulatory', 'Court record', 'Company registry', 'Search result', 'Other'].map(x => (0, jsx_runtime_1.jsx)("option", { children: x }, x)) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Search query used", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.query || '', onChange: e => set('query', e.target.value) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Candidate", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: f.candidate_id || '', onChange: e => set('candidate_id', e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Case-level" }), c.candidates.map((k) => (0, jsx_runtime_1.jsxs)("option", { value: k.id, children: ["#", k.seq, " ", k.name] }, k.id))] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Relevant supporting extract", style: { gridColumn: '1 / -1' }, hint: "Short extract in your own words or a brief quotation", children: (0, jsx_runtime_1.jsx)("textarea", { className: "input", value: f.extract || '', onChange: e => set('extract', e.target.value) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Verification status", children: (0, jsx_runtime_1.jsx)("select", { className: "input", value: f.verification, onChange: e => set('verification', e.target.value), children: verification.filter(v => v !== 'AI-generated interpretation').map(v => (0, jsx_runtime_1.jsx)("option", { children: v }, v)) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Legal stage", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: f.legal_stage || '', onChange: e => set('legal_stage', e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Not applicable" }), ['Allegation', 'Investigation', 'Charged / indicted', 'Conviction', 'Acquittal / dismissed', 'Other outcome'].map(x => (0, jsx_runtime_1.jsx)("option", { children: x }, x))] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Analyst comment", style: { gridColumn: '1 / -1' }, children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.analyst_comment || '', onChange: e => set('analyst_comment', e.target.value) }) })] }), err && (0, jsx_runtime_1.jsx)("div", { style: { marginTop: 10 }, children: (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: err }) })] });
}

},
"pages/Fatf":function(require,exports,module){
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = FatfMonitoring;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const ui_1 = require("ui");
const auth_1 = require("auth");
// FATF Monitoring. Official FATF information and this application's own risk scores are always shown apart:
// "Official FATF" labels what FATF published; "App score" labels the application's calculation (not a FATF rating).
const STATUS_TONE = { black: 'bad', grey: 'warn', removed: 'info', not_listed: '', unknown: 'purple' };
const BAND_TONE = { 'Very high': 'bad', High: 'bad', Medium: 'warn', Lower: 'ok', 'Not fully assessed': 'purple' };
const CHANGE_LABEL = {
    added_grey: 'Added to grey list', added_black: 'Added to black list', removed_grey: 'Removed from grey list', removed_black: 'Removed from black list',
    moved_to_black: 'Moved to black list', moved_to_grey: 'Moved to grey list', measures_changed: 'Required measures changed',
};
const Official = () => (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "info", title: "Published by FATF", children: "Official FATF" });
const AppScore = () => (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", title: "Calculated by AML Intelligence with the methodology shown \u2014 not issued by FATF", children: "App score \u2014 not FATF" });
function Impact({ before, after }) {
    if (before == null || after == null)
        return (0, jsx_runtime_1.jsx)("span", { className: "muted", children: "\u2014" });
    const d = after - before;
    return (0, jsx_runtime_1.jsxs)("span", { children: [before, " \u2192 ", (0, jsx_runtime_1.jsx)("b", { children: after }), " ", d !== 0 && (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: d > 0 ? 'bad' : 'ok', children: [d > 0 ? '+' : '', d] })] });
}
function ScoreCell({ r }) {
    if (r.score == null)
        return (0, jsx_runtime_1.jsx)("span", { className: "muted", children: "\u2014" });
    return (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", style: { gap: 6 }, children: [(0, jsx_runtime_1.jsx)("b", { style: { fontSize: 15 }, children: r.score }), (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: BAND_TONE[r.flags?.band] ?? '', title: r.flags?.complete ? 'Fully assessed' : 'Some inputs are missing or out of date', children: r.flags?.band })] });
}
function Summary({ ov, reload }) {
    const [day, setDay] = (0, react_1.useState)('');
    const [s, setS] = (0, react_1.useState)(ov.today);
    const toast = (0, ui_1.useToast)();
    (0, react_1.useEffect)(() => { setS(ov.today); }, [ov]);
    const pick = async (d) => { setDay(d); if (d)
        setS(await api_1.api.get(`/fatf/summary?day=${d}`));
    else
        setS(ov.today); };
    const copy = async () => { const t = await api_1.api.get(`/fatf/summary${day ? `?day=${day}` : ''}`); await navigator.clipboard.writeText(t.text); toast('Summary copied', 'ok'); };
    const tone = s.state === 'unknown' ? 'warn' : s.state === 'updates' ? 'info' : 'ok';
    return (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Daily summary", actions: (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)("input", { type: "date", className: "input", value: day, onChange: e => pick(e.target.value), "aria-label": "Summary date", style: { width: 160 } }), (0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: copy, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Copy, { size: 14 }), "Copy text"] })] }), children: [(0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: tone, title: s.state === 'unknown' ? 'Result unknown' : s.state === 'none' ? 'No updates' : 'Updates', children: s.message }), (0, jsx_runtime_1.jsxs)("p", { className: "small muted", style: { marginTop: 8 }, children: ["\u201CChecked\u201D is when this application looked (UTC day ", s.day, "). \u201CFATF published\u201D is FATF\u2019s own date. They are different dates."] }), s.checks.length > 0 && (0, jsx_runtime_1.jsxs)("p", { className: "small", children: ["Checks on this day: ", s.checks.map((c) => (0, jsx_runtime_1.jsxs)("span", { style: { marginRight: 10 }, children: [(0, api_1.fmtDate)(c.started_at), " ", (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: c.status === 'ok' ? 'ok' : c.status === 'failed' ? 'bad' : 'info', children: c.status })] }, c.id))] })] }), s.publications.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "New publications", children: s.publications.map((p) => (0, jsx_runtime_1.jsx)("div", { className: "work-item", children: (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("a", { href: p.url, target: "_blank", rel: "noreferrer", children: [p.title, " ", (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 12 })] }), (0, jsx_runtime_1.jsxs)("div", { className: "small muted", children: ["FATF published ", p.published ? (0, api_1.fmtDay)(p.published) : 'date not stated', " \u00B7 checked ", (0, api_1.fmtDate)(p.first_seen)] })] }) }, p.url)) }), s.listing_changes.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Listing changes", children: (0, jsx_runtime_1.jsx)(ChangeTable, { rows: s.listing_changes }) }), s.score_changes.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Card, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: ["Score changes ", (0, jsx_runtime_1.jsx)(AppScore, {})] }), children: (0, jsx_runtime_1.jsx)(ui_1.DataTable, { rows: s.score_changes, search: false, cols: [
                        { key: 'country', label: 'Country' },
                        { key: 'score', label: 'Previous → current', render: (r) => (0, jsx_runtime_1.jsx)(Impact, { before: r.previous, after: r.score }) },
                        { key: 'explanation', label: 'Why' }
                    ] }) }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Last check", children: [ov.last_check ? (0, jsx_runtime_1.jsxs)("div", { className: "small col", style: { gap: 4 }, children: [(0, jsx_runtime_1.jsxs)("div", { children: ["Last attempt: ", (0, api_1.fmtDate)(ov.last_check.started_at), " ", (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: ov.last_check.status === 'ok' ? 'ok' : 'bad', children: ov.last_check.status }), ov.last_check.detail?.errors?.length > 0 && (0, jsx_runtime_1.jsxs)("span", { className: "muted", children: [" \u2014 ", ov.last_check.detail.errors.join('; ')] })] }), (0, jsx_runtime_1.jsxs)("div", { children: ["Last successful verification: ", ov.last_success ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, api_1.fmtDate)(ov.last_success.started_at), " ", ov.last_success.detail?.method === 'import' ? '(from saved FATF pages)' : ov.last_success.detail?.method === 'fincen' ? '(automatic — FATF decisions as reported by FinCEN)' : '(automatic — fatf-gafi.org)'] }) : 'never'] }), ov.statements && (0, jsx_runtime_1.jsxs)("div", { children: [ov.statements.reported_by ? `Read from ${ov.statements.reported_by}: ` : 'Statements read: ', ['grey', 'black'].map(k => ov.statements[k] && (0, jsx_runtime_1.jsxs)("a", { style: { marginRight: 10 }, href: ov.statements[k].url, target: "_blank", rel: "noreferrer", children: [k === 'grey' ? 'Increased monitoring' : 'Call for action', " \u2014 FATF published ", ov.statements[k].published ? (0, api_1.fmtDay)(ov.statements[k].published) : ov.statements[k].period, " ", (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 11 })] }, k))] })] }) : (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: "Not checked yet", children: "Press \u201CCheck FATF now\u201D. The check reads only the official FATF website." }), (0, jsx_runtime_1.jsxs)("button", { className: "btn ghost", style: { marginTop: 8 }, onClick: reload, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.RefreshCw, { size: 14 }), "Refresh view"] })] })] });
}
function ChangeTable({ rows }) {
    return (0, jsx_runtime_1.jsx)(ui_1.DataTable, { rows: rows, search: false, cols: [
            { key: 'country', label: 'Country', render: r => (0, jsx_runtime_1.jsx)("b", { children: r.country }) },
            { key: 'change', label: 'Change', render: r => (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: r.change.startsWith('added') || r.change === 'moved_to_black' ? 'bad' : r.change.startsWith('removed') ? 'ok' : 'warn', children: CHANGE_LABEL[r.change] || r.change }) },
            { key: 'published', label: 'FATF published', render: r => r.published ? (0, api_1.fmtDay)(r.published) : (0, jsx_runtime_1.jsx)("span", { className: "muted", children: "not stated" }) },
            { key: 'checked_at', label: 'Checked', render: r => (0, api_1.fmtDay)(r.checked_at) + (r.origin === 'baseline' ? ' (first check)' : '') },
            { key: 'summary', label: 'Summary' },
            { key: 'score', label: 'Score impact (app)', render: r => (0, jsx_runtime_1.jsx)(Impact, { before: r.score_before, after: r.score_after }) },
            { key: 'source_url', label: 'Source', render: r => r.source_url ? (0, jsx_runtime_1.jsxs)("a", { href: r.source_url, target: "_blank", rel: "noreferrer", onClick: e => e.stopPropagation(), children: ["FATF ", (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 11 })] }) : '—' },
        ] });
}
function ListTab({ listing, onOpen, changes }) {
    const [rows, setRows] = (0, react_1.useState)(null);
    const [removed, setRemoved] = (0, react_1.useState)([]);
    (0, react_1.useEffect)(() => { api_1.api.get(`/fatf/countries?listing=${listing}`).then(setRows); if (listing === 'grey')
        api_1.api.get('/fatf/countries?listing=removed').then(setRemoved); }, [listing]);
    const mine = changes.filter(c => listing === 'grey' ? /grey|moved/.test(c.change) : /black|moved|measures/.test(c.change));
    if (!rows)
        return (0, jsx_runtime_1.jsx)(ui_1.Spinner, {});
    return (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsx)(ui_1.Card, { pad: false, title: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: [listing === 'grey' ? 'Jurisdictions under increased monitoring' : 'High-risk jurisdictions subject to a call for action', " ", (0, jsx_runtime_1.jsx)(Official, {})] }), children: !rows.length ? (0, jsx_runtime_1.jsx)("div", { style: { padding: 16 }, children: (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: "No verified list yet", children: "Run a FATF check. Until then the list is unknown \u2014 not empty." }) }) :
                    (0, jsx_runtime_1.jsx)(ui_1.DataTable, { rows: rows, onRow: r => onOpen(r.code), cols: [
                            { key: 'name', label: 'Country', render: r => (0, jsx_runtime_1.jsx)("b", { children: r.name }) },
                            ...(listing === 'black' ? [{ key: 'measures', label: 'Measures FATF calls for', render: (r) => (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: r.official.measures === 'countermeasures' ? 'bad' : 'warn', children: r.official.measures }) }] : []),
                            { key: 'published', label: 'FATF published', render: r => r.official.published ? (0, api_1.fmtDay)(r.official.published) : '—' },
                            { key: 'verified', label: 'Last verified', render: r => (0, api_1.fmtDate)(r.official.last_verified) },
                            { key: 'score', label: 'App score', render: r => (0, jsx_runtime_1.jsx)(ScoreCell, { r: r }), sort: r => r.score ?? -1 },
                            { key: 'source', label: 'Source', render: r => r.official.source_url ? (0, jsx_runtime_1.jsxs)("a", { href: r.official.source_url, target: "_blank", rel: "noreferrer", onClick: e => e.stopPropagation(), children: ["Statement ", (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 11 })] }) : '—' },
                        ] }) }), listing === 'grey' && removed.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Card, { pad: false, title: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: ["Removed from FATF lists ", (0, jsx_runtime_1.jsx)(Official, {})] }), children: (0, jsx_runtime_1.jsx)(ui_1.DataTable, { rows: removed, search: false, onRow: r => onOpen(r.code), cols: [
                        { key: 'name', label: 'Country', render: r => (0, jsx_runtime_1.jsx)("b", { children: r.name }) },
                        { key: 'published', label: 'Removal published', render: r => r.official.published ? (0, api_1.fmtDay)(r.official.published) : '—' },
                        { key: 'score', label: 'App score', render: r => (0, jsx_runtime_1.jsx)(ScoreCell, { r: r }) },
                        { key: 'source', label: 'Source', render: r => r.official.source_url ? (0, jsx_runtime_1.jsxs)("a", { href: r.official.source_url, target: "_blank", rel: "noreferrer", onClick: e => e.stopPropagation(), children: ["Statement ", (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 11 })] }) : '—' }
                    ] }) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { pad: false, title: "Additions, removals and progress recorded", children: mine.length ? (0, jsx_runtime_1.jsx)(ChangeTable, { rows: mine }) : (0, jsx_runtime_1.jsx)("div", { style: { padding: 16 }, className: "small muted", children: "No changes recorded yet. Progress text for each country is in the FATF statement (Source link)." }) })] });
}
const TOPIC = 'https://www.fatf-gafi.org/en/topics/high-risk-and-other-monitored-jurisdictions.html';
function ImportStatements({ blocked, onDone }) {
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [res, setRes] = (0, react_1.useState)(null);
    const toast = (0, ui_1.useToast)();
    const send = async (files) => {
        if (!files?.length)
            return;
        const fd = new FormData();
        Array.from(files).forEach(f => fd.append('files', f));
        setBusy(true);
        try {
            const r = await api_1.api.post('/fatf/import', fd);
            setRes(r);
            toast(r.status === 'ok' ? 'FATF lists verified from your saved pages' : 'One statement imported — import the other one too', r.status === 'ok' ? 'ok' : 'bad');
            onDone();
        }
        catch (e) {
            toast(e.message, 'bad');
        }
        finally {
            setBusy(false);
        }
    };
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileUp, { size: 16 }), "Import saved FATF pages"] }), children: [blocked && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", title: "The FATF website blocked the automatic check", children: "fatf-gafi.org answered with an anti-bot browser check. The application does not get around these checks, so the lists are verified from pages you open and save yourself." }), (0, jsx_runtime_1.jsxs)("ol", { className: "small", style: { margin: '8px 0', paddingLeft: 18, lineHeight: 1.7 }, children: [(0, jsx_runtime_1.jsxs)("li", { children: ["Open ", (0, jsx_runtime_1.jsxs)("a", { href: TOPIC, target: "_blank", rel: "noreferrer", children: ["FATF \u2014 High-risk and other monitored jurisdictions ", (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 11 })] }), " in your browser."] }), (0, jsx_runtime_1.jsxs)("li", { children: ["Open the latest ", (0, jsx_runtime_1.jsx)("b", { children: "Jurisdictions under Increased Monitoring" }), " statement and save it: ", (0, jsx_runtime_1.jsx)("b", { children: "Ctrl+S" }), " \u2192 \u201CWebpage, HTML only\u201D (or \u201CSingle file\u201D). Do the same for the latest ", (0, jsx_runtime_1.jsx)("b", { children: "High-Risk Jurisdictions subject to a Call for Action" }), " statement. A PDF of the statement also works."] }), (0, jsx_runtime_1.jsx)("li", { children: "Choose both files here. The application checks that each file is a FATF statement saved from www.fatf-gafi.org, then updates the lists and scores." })] }), (0, jsx_runtime_1.jsxs)("label", { className: "btn primary", style: { cursor: busy ? 'wait' : 'pointer' }, children: [busy ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : (0, jsx_runtime_1.jsx)(lucide_react_1.FileUp, { size: 14 }), "Choose saved statement(s)", (0, jsx_runtime_1.jsx)("input", { type: "file", multiple: true, accept: ".html,.htm,.mhtml,.mht,.pdf", style: { display: 'none' }, disabled: busy, onChange: e => { send(e.target.files); e.target.value = ''; } })] }), res && (0, jsx_runtime_1.jsxs)("div", { className: "small", style: { marginTop: 10 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: res.status === 'ok' ? 'ok' : 'warn', children: res.status === 'ok' ? 'Verified' : 'Partly verified' }), ' ', res.grey != null && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["Grey list: ", res.grey, " \u00B7 "] }), res.black != null && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["Black list: ", res.black, " \u00B7 "] }), res.changes, " change", res.changes === 1 ? '' : 's', " recorded", res.notes?.map((n, i) => (0, jsx_runtime_1.jsx)("div", { className: "muted", children: n }, i))] })] });
}
const EFF_TONE = { HE: 'ok', SE: 'info', ME: 'warn', LE: 'bad' };
const TC_TONE = { C: 'ok', LC: 'info', PC: 'warn', NC: 'bad', 'N/A': '' };
const IMP_TONE = { high: 'bad', medium: 'warn', low: 'info' };
const RATINGS_PAGE = 'https://www.fatf-gafi.org/en/publications/Mutualevaluations/Assessment-ratings.html';
function Chip({ v, tone, title }) {
    return (0, jsx_runtime_1.jsx)("span", { className: `badge ${v ? tone[v] ?? '' : ''}`, title: title, style: { minWidth: 30, justifyContent: 'center', padding: '1px 5px', fontSize: 11 }, children: v || '—' });
}
function RatingsDetail({ j, cur, onClose }) {
    return (0, jsx_runtime_1.jsx)(ui_1.Modal, { wide: true, title: `${j.name} — FATF ratings (${j.report_type} ${j.report_date})`, onClose: onClose, children: (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(Official, {}), (0, jsx_runtime_1.jsxs)("span", { className: "small", children: ["Assessed by ", j.body || '—', " \u00B7 FATF file of ", cur.fatf_updated ? (0, api_1.fmtDay)(cur.fatf_updated) : 'date not stated'] }), j.link && (0, jsx_runtime_1.jsxs)("a", { className: "small", href: j.link, target: "_blank", rel: "noreferrer", children: ["Report on fatf-gafi.org ", (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 11 })] })] }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Effectiveness \u2014 11 Immediate Outcomes", children: (0, jsx_runtime_1.jsx)("table", { className: "tbl", children: (0, jsx_runtime_1.jsx)("tbody", { children: Object.entries(j.effectiveness).map(([k, v]) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { style: { width: 60 }, children: (0, jsx_runtime_1.jsx)("b", { children: k }) }), (0, jsx_runtime_1.jsxs)("td", { children: [cur.io_short[k], (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: cur.labels[k] })] }), (0, jsx_runtime_1.jsxs)("td", { style: { width: 150 }, children: [(0, jsx_runtime_1.jsx)(Chip, { v: v, tone: EFF_TONE }), " ", cur.eff_label[v] || ''] })] }, k)) }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Technical compliance \u2014 40 Recommendations", children: (0, jsx_runtime_1.jsx)("table", { className: "tbl", children: (0, jsx_runtime_1.jsx)("tbody", { children: Object.entries(j.technical).map(([k, v]) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { style: { width: 60 }, children: (0, jsx_runtime_1.jsx)("b", { children: k }) }), (0, jsx_runtime_1.jsxs)("td", { children: [cur.labels[k] || '', cur.key_recs[k] && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "key for customer due diligence" })] }), (0, jsx_runtime_1.jsxs)("td", { style: { width: 190 }, children: [(0, jsx_runtime_1.jsx)(Chip, { v: v, tone: TC_TONE }), " ", cur.tc_label[v] || ''] })] }, k)) }) }) }), (0, jsx_runtime_1.jsxs)("p", { className: "small muted", children: ["Weakness index ", j.index, "/100 is this application\u2019s calculation from FATF\u2019s ratings \u2014 not a FATF score."] })] }) });
}
function MutualEvaluations() {
    const [d, setD] = (0, react_1.useState)(null);
    const [open, setOpen] = (0, react_1.useState)(null);
    const [busy, setBusy] = (0, react_1.useState)(false);
    const { auth } = (0, auth_1.useAuth)();
    const toast = (0, ui_1.useToast)();
    const load = () => api_1.api.get('/fatf/ratings').then(setD);
    (0, react_1.useEffect)(() => { load(); }, []);
    const upload = async (f) => {
        if (!f)
            return;
        const fd = new FormData();
        fd.append('file', f);
        setBusy(true);
        try {
            const r = await api_1.api.post('/fatf/ratings/import', fd);
            toast(r.status === 'imported' ? 'FATF ratings imported' : r.message, 'ok');
            load();
        }
        catch (e) {
            toast(e.message, 'bad');
        }
        finally {
            setBusy(false);
        }
    };
    const scan = async () => {
        try {
            const r = await api_1.api.post('/fatf/ratings/scan');
            toast(r.results.length ? r.results.map((x) => `${x.file}: ${x.status}${x.message ? ' — ' + x.message : ''}`).join('; ') : 'No new FATF ratings file in the folder', r.results.some((x) => x.status === 'refused') ? 'bad' : 'ok');
            load();
        }
        catch (e) {
            toast(e.message, 'bad');
        }
    };
    const setFolder = async () => {
        const f = window.prompt('Folder to watch for FATF’s ratings file (leave empty for Downloads):', d.folder);
        if (f === null)
            return;
        try {
            await api_1.api.put('/fatf/ratings/folder', { folder: f });
            load();
        }
        catch (e) {
            toast(e.message, 'bad');
        }
    };
    if (!d)
        return (0, jsx_runtime_1.jsx)(ui_1.Spinner, {});
    const cur = d.current;
    return (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsxs)(ui_1.Card, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: ["FATF consolidated assessment ratings ", (0, jsx_runtime_1.jsx)(Official, {})] }), actions: (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", children: [d.folder_watched && (0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: scan, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.RefreshCw, { size: 14 }), "Check folder now"] }), (0, jsx_runtime_1.jsxs)("label", { className: "btn primary", style: { cursor: busy ? 'wait' : 'pointer' }, children: [busy ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : (0, jsx_runtime_1.jsx)(lucide_react_1.FileUp, { size: 14 }), "Upload file", (0, jsx_runtime_1.jsx)("input", { type: "file", accept: ".xlsx", style: { display: 'none' }, onChange: e => { upload(e.target.files?.[0]); e.target.value = ''; } })] })] }), children: [(0, jsx_runtime_1.jsxs)("p", { className: "small", style: { marginTop: 0 }, children: ["FATF does not allow programs to download this file (its robots.txt closes that folder, and the site blocks automated requests). When FATF updates it, download the Excel file from ", (0, jsx_runtime_1.jsxs)("a", { href: RATINGS_PAGE, target: "_blank", rel: "noreferrer", children: ["FATF \u2014 Consolidated assessment ratings ", (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 11 })] }), ".", d.folder_watched ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" The application finds it by itself in ", (0, jsx_runtime_1.jsx)("b", { children: d.folder }), " ", (0, auth_1.roleAtLeast)(auth?.user, 'Admin') && (0, jsx_runtime_1.jsx)("button", { className: "btn ghost", style: { padding: '0 6px' }, onClick: setFolder, children: "change" }), " (checked every minute while the application is open, and by the daily FATF task), reads it and shows what changed."] }) : (0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: " Then upload it here." })] }), cur ? (0, jsx_runtime_1.jsxs)("div", { className: "small", children: ["FATF\u2019s version: ", (0, jsx_runtime_1.jsx)("b", { children: cur.fatf_updated ? (0, api_1.fmtDay)(cur.fatf_updated) : 'date not stated' }), " \u00B7 imported ", (0, api_1.fmtDate)(cur.imported_at), " (", cur.via, ", ", cur.filename, ") \u00B7 ", cur.jurisdictions.length, " jurisdictions \u00B7 versions kept: ", d.versions ?? d.history.length, cur.previous && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u00B7 compared with FATF\u2019s version of ", cur.previous.fatf_updated ? (0, api_1.fmtDay)(cur.previous.fatf_updated) : '—'] }), cur.unrecognised?.length > 0 && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "warn", children: ["Not matched to a country: ", cur.unrecognised.join(', ')] })] })
                        : (0, jsx_runtime_1.jsxs)(ui_1.Empty, { title: "No ratings file yet", children: ["Download FATF\u2019s Excel file \u2014 the application picks it up from ", d.folder_watched ? d.folder : 'an upload', "."] })] }), cur && (0, jsx_runtime_1.jsx)(ui_1.Card, { title: cur.previous ? `Important notices — what changed since FATF’s version of ${cur.previous.fatf_updated ? (0, api_1.fmtDay)(cur.previous.fatf_updated) : 'the previous file'}` : 'Important notices — first version recorded', children: !cur.notices.length ? (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "ok", children: "No rating changed between the two versions." }) : cur.notices.map((n, i) => (0, jsx_runtime_1.jsxs)("div", { className: "work-item", style: { alignItems: 'flex-start' }, children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: IMP_TONE[n.importance], children: n.importance === 'high' ? 'Important' : n.importance === 'medium' ? 'Note' : 'For information' }), (0, jsx_runtime_1.jsxs)("div", { style: { flex: 1 }, children: [(0, jsx_runtime_1.jsx)("b", { children: n.title }), (0, jsx_runtime_1.jsx)("div", { className: "small", children: n.detail }), n.changes?.length > 0 && (0, jsx_runtime_1.jsx)("div", { className: "row", style: { marginTop: 4, flexWrap: 'wrap', gap: 4 }, children: n.changes.map((c) => (0, jsx_runtime_1.jsxs)("span", { className: "small", title: c.label, children: [(0, jsx_runtime_1.jsx)("b", { children: c.item }), " ", (0, jsx_runtime_1.jsx)(Chip, { v: c.before, tone: c.item.startsWith('IO') ? EFF_TONE : TC_TONE }), " \u2192 ", (0, jsx_runtime_1.jsx)(Chip, { v: c.after, tone: c.item.startsWith('IO') ? EFF_TONE : TC_TONE })] }, c.item)) })] }), n.index_after != null && (0, jsx_runtime_1.jsxs)("span", { className: "small nowrap", children: ["Index ", n.index_before != null && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [n.index_before, " \u2192 "] }), (0, jsx_runtime_1.jsx)("b", { children: n.index_after })] }), n.link && (0, jsx_runtime_1.jsxs)("a", { className: "small", href: n.link, target: "_blank", rel: "noreferrer", children: ["Report ", (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 11 })] })] }, i)) }), cur && (0, jsx_runtime_1.jsxs)(ui_1.Card, { pad: false, title: "Ratings by jurisdiction", children: [(0, jsx_runtime_1.jsx)(ui_1.DataTable, { rows: cur.jurisdictions, onRow: (r) => setOpen(r), cols: [
                            { key: 'name', label: 'Jurisdiction', render: (r) => (0, jsx_runtime_1.jsx)("b", { children: r.name }) },
                            { key: 'report', label: 'Report', render: (r) => (0, jsx_runtime_1.jsxs)("span", { className: "small", children: [r.report_type, " ", r.report_date, (0, jsx_runtime_1.jsx)("div", { className: "muted", children: r.body })] }), sort: (r) => r.report_date },
                            { key: 'eff', label: 'Effectiveness IO1–IO11', render: (r) => (0, jsx_runtime_1.jsx)("span", { className: "row nowrap", style: { gap: 2 }, children: Object.entries(r.effectiveness).map(([k, v]) => (0, jsx_runtime_1.jsx)(Chip, { v: v, tone: EFF_TONE, title: `${k} ${cur.io_short[k]}` }, k)) }) },
                            { key: 'tc', label: 'Technical compliance (40)', render: (r) => { const c = {}; Object.values(r.technical).forEach((v) => { c[v || '—'] = (c[v || '—'] || 0) + 1; }); return (0, jsx_runtime_1.jsx)("span", { className: "row nowrap", style: { gap: 3 }, children: ['C', 'LC', 'PC', 'NC'].map(k => (0, jsx_runtime_1.jsxs)("span", { className: "small", children: [(0, jsx_runtime_1.jsx)(Chip, { v: k, tone: TC_TONE }), " ", c[k] || 0] }, k)) }); } },
                            { key: 'key', label: 'Key recommendations PC/NC', render: (r) => (0, jsx_runtime_1.jsx)("span", { className: "small", children: r.key_weak.join(', ') || '—' }) },
                            { key: 'index', label: 'Weakness index (app)', render: (r) => (0, jsx_runtime_1.jsxs)("span", { children: [(0, jsx_runtime_1.jsx)("b", { children: r.index }), r.index_previous != null && r.index_previous !== r.index && (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: [" (was ", r.index_previous, ")"] })] }), sort: (r) => r.index },
                        ] }), (0, jsx_runtime_1.jsxs)("p", { className: "small muted", style: { padding: '8px 12px' }, children: [cur.method.how, " ", cur.method.score] })] }), open && (0, jsx_runtime_1.jsx)(RatingsDetail, { j: open, cur: cur, onClose: () => setOpen(null) })] });
}
function Publications() {
    const [rows, setRows] = (0, react_1.useState)(null);
    const toast = (0, ui_1.useToast)();
    const load = () => api_1.api.get('/fatf/publications').then(setRows);
    (0, react_1.useEffect)(() => { load(); }, []);
    const imp = async (f) => {
        if (!f)
            return;
        const fd = new FormData();
        fd.append('file', f);
        try {
            await api_1.api.post('/fatf/publications/import', fd);
            toast('Publication added', 'ok');
            load();
        }
        catch (e) {
            toast(e.message, 'bad');
        }
    };
    if (!rows)
        return (0, jsx_runtime_1.jsx)(ui_1.Spinner, {});
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { pad: false, title: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: ["FATF guidance, reports and statements ", (0, jsx_runtime_1.jsx)(Official, {})] }), actions: (0, jsx_runtime_1.jsxs)("label", { className: "btn", title: "If fatf-gafi.org blocks the automatic check: open the publication in your browser, save it (Ctrl+S) or download its PDF, and add it here", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileUp, { size: 14 }), "Add saved publication", (0, jsx_runtime_1.jsx)("input", { type: "file", accept: ".html,.htm,.mhtml,.mht,.pdf", style: { display: 'none' }, onChange: e => { imp(e.target.files?.[0]); e.target.value = ''; } })] }), children: [!rows.length ? (0, jsx_runtime_1.jsx)("div", { style: { padding: 16 }, children: (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: "Nothing collected yet", children: "Run a FATF check. Publications are read from fatf-gafi.org once a day." }) }) :
                (0, jsx_runtime_1.jsx)(ui_1.DataTable, { rows: rows, cols: [
                        { key: 'title', label: 'Publication', render: r => (0, jsx_runtime_1.jsxs)("a", { href: r.url, target: "_blank", rel: "noreferrer", children: [r.title, " ", (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 11 })] }) },
                        { key: 'doc_type', label: 'Type', render: r => (0, jsx_runtime_1.jsx)(ui_1.Badge, { children: r.doc_type || '—' }) },
                        { key: 'published', label: 'FATF published', render: r => r.published ? (0, api_1.fmtDay)(r.published) : (0, jsx_runtime_1.jsx)("span", { className: "muted", children: "not stated" }), sort: r => r.published || '' },
                        { key: 'first_seen', label: 'First seen by the app', render: r => (0, api_1.fmtDate)(r.first_seen) + (r.historical ? ' (existing at first check)' : '') },
                    ] }), (0, jsx_runtime_1.jsx)("p", { className: "small muted", style: { padding: '8px 12px' }, children: "These also appear in Updates, where they can be assigned and reviewed like any other regulatory update." })] });
}
function Scores({ onOpen }) {
    const [rows, setRows] = (0, react_1.useState)(null);
    const [only, setOnly] = (0, react_1.useState)('');
    (0, react_1.useEffect)(() => { api_1.api.get('/fatf/countries').then(setRows); }, []);
    const view = (0, react_1.useMemo)(() => (rows || []).filter(r => !only || (only === 'incomplete' ? !r.flags.complete : only === 'changed' ? r.previous != null : r.official.status === only)), [rows, only]);
    if (!rows)
        return (0, jsx_runtime_1.jsx)(ui_1.Spinner, {});
    const incomplete = rows.filter(r => !r.flags.complete).length;
    return (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "warn", title: "These scores are calculated by this application \u2014 they are not FATF ratings", children: ["FATF publishes listing decisions, not numeric scores. A country that is not on a FATF list is not treated as low risk: its band shows \u201CNot fully assessed\u201D until the team has entered the other factors. ", incomplete, " of ", rows.length, " countries are not fully assessed."] }), (0, jsx_runtime_1.jsx)(ui_1.Card, { pad: false, title: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: ["Country risk scores ", (0, jsx_runtime_1.jsx)(AppScore, {})] }), children: (0, jsx_runtime_1.jsx)(ui_1.DataTable, { rows: view, onRow: r => onOpen(r.code), toolbar: (0, jsx_runtime_1.jsxs)("select", { className: "input", style: { width: 210 }, value: only, onChange: e => setOnly(e.target.value), "aria-label": "Show", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "All countries" }), (0, jsx_runtime_1.jsx)("option", { value: "black", children: "Black list" }), (0, jsx_runtime_1.jsx)("option", { value: "grey", children: "Grey list" }), (0, jsx_runtime_1.jsx)("option", { value: "removed", children: "Removed" }), (0, jsx_runtime_1.jsx)("option", { value: "incomplete", children: "Not fully assessed" }), (0, jsx_runtime_1.jsx)("option", { value: "changed", children: "Score has changed" })] }), cols: [
                        { key: 'name', label: 'Country', render: r => (0, jsx_runtime_1.jsx)("b", { children: r.name }) },
                        { key: 'status', label: 'FATF status (official)', render: r => (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: STATUS_TONE[r.official.status], children: r.official.status_label }), sort: r => r.official.status },
                        { key: 'score', label: 'App score (0–100)', render: r => (0, jsx_runtime_1.jsx)(ScoreCell, { r: r }), sort: r => r.score ?? -1 },
                        { key: 'previous', label: 'Previous', render: r => r.previous ?? '—' },
                        { key: 'explanation', label: 'Last change', render: r => (0, jsx_runtime_1.jsx)("span", { className: "small", children: r.previous != null ? r.explanation : 'First calculation' }) },
                        { key: 'missing', label: 'Missing / outdated', render: r => (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: [...(r.flags.missing || []), ...(r.flags.outdated || [])].join('; ') || '—' }) },
                        { key: 'verified', label: 'Last verified', render: r => (0, api_1.fmtDay)(r.official.last_verified) },
                    ] }) })] });
}
function Methodology() {
    const [m, setM] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => { api_1.api.get('/fatf/methodology').then(setM); }, []);
    if (!m)
        return (0, jsx_runtime_1.jsx)(ui_1.Spinner, {});
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Calculator, { size: 16 }), m.title, " \u2014 version ", m.version] }), children: [(0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: m.not_fatf }), (0, jsx_runtime_1.jsx)("p", { children: m.scale }), (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Component" }), (0, jsx_runtime_1.jsx)("th", { children: "Points" }), (0, jsx_runtime_1.jsx)("th", { children: "Input" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: m.components.map((c) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsxs)("td", { children: [c.label, c.why && (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: c.why })] }), (0, jsx_runtime_1.jsx)("td", { children: typeof c.points === 'number' ? `+${c.points}` : c.points }), (0, jsx_runtime_1.jsx)("td", { children: c.official_input ? (0, jsx_runtime_1.jsx)(Official, {}) : c.team_input ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { children: "Entered by the team, with source and date" }) : (0, jsx_runtime_1.jsx)(ui_1.Badge, { children: "Method" }) })] }, c.key)) })] }), (0, jsx_runtime_1.jsxs)("p", { children: [m.cap, " Bands: ", m.bands.map((b) => `${b.label} ≥ ${b.min}`).join(' · '), "."] }), (0, jsx_runtime_1.jsx)("p", { children: m.completeness }), (0, jsx_runtime_1.jsx)("p", { className: "small muted", children: m.sources })] });
}
function CountryModal({ code, onClose, canEdit, onSaved }) {
    const [c, setC] = (0, react_1.useState)(null);
    const [m, setM] = (0, react_1.useState)(null);
    const [f, setF] = (0, react_1.useState)({ factor: 'eu_high_risk', value: 'no', source: '', as_of: new Date().toISOString().slice(0, 10), reason: '' });
    const toast = (0, ui_1.useToast)();
    (0, react_1.useEffect)(() => { api_1.api.get(`/fatf/countries/${code}`).then(setC); api_1.api.get('/fatf/methodology').then(setM); }, [code]);
    if (!c || !m)
        return (0, jsx_runtime_1.jsx)(ui_1.Modal, { title: "Country", onClose: onClose, children: (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) });
    const meta = m.factors[f.factor];
    const save = async () => {
        try {
            setC(await api_1.api.put(`/fatf/countries/${code}/factors`, f));
            toast('Saved — score recalculated', 'ok');
            onSaved();
        }
        catch (e) {
            toast(e.message, 'bad');
        }
    };
    const del = async (factor) => { setC(await api_1.api.del(`/fatf/countries/${code}/factors/${factor}`)); onSaved(); };
    return (0, jsx_runtime_1.jsx)(ui_1.Modal, { wide: true, title: `${c.name} (${c.code})`, onClose: onClose, children: (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsxs)(ui_1.Card, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: ["FATF listing status ", (0, jsx_runtime_1.jsx)(Official, {})] }), children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: STATUS_TONE[c.official.status], children: c.official.status_label }), c.official.status === 'black' && c.official.measures && (0, jsx_runtime_1.jsxs)("span", { children: ["Measures FATF calls for: ", (0, jsx_runtime_1.jsx)("b", { children: c.official.measures })] }), c.official.status === 'removed' && c.official.measures && (0, jsx_runtime_1.jsx)("span", { children: c.official.measures })] }), (0, jsx_runtime_1.jsxs)("div", { className: "small", style: { marginTop: 6 }, children: ["FATF published: ", c.official.published ? (0, api_1.fmtDay)(c.official.published) : '—', " \u00B7 Last verified: ", (0, api_1.fmtDate)(c.official.last_verified), c.official.verified_how && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" (", c.official.verified_how, ")"] }), c.official.source_url && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u00B7 ", (0, jsx_runtime_1.jsxs)("a", { href: c.official.source_url, target: "_blank", rel: "noreferrer", children: ["Source ", (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 11 })] })] })] })] }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: ["Risk score ", (0, jsx_runtime_1.jsx)(AppScore, {})] }), children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ScoreCell, { r: c }), (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: ["Previous: ", c.previous ?? '—'] })] }), c.previous != null && (0, jsx_runtime_1.jsxs)("p", { className: "small", children: ["Why it changed: ", c.explanation] }), (c.flags.missing?.length > 0 || c.flags.outdated?.length > 0) && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", title: "Missing or outdated", children: [...c.flags.missing, ...c.flags.outdated].join('; ') }), (0, jsx_runtime_1.jsxs)("table", { className: "tbl", style: { marginTop: 8 }, children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Component" }), (0, jsx_runtime_1.jsx)("th", { children: "Points" }), (0, jsx_runtime_1.jsx)("th", { children: "Source" }), (0, jsx_runtime_1.jsx)("th", { children: "Dated" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: c.components.map((x, i) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsxs)("td", { children: [x.label, x.detail && (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: x.detail })] }), (0, jsx_runtime_1.jsxs)("td", { children: [x.points > 0 ? '+' : '', x.points] }), (0, jsx_runtime_1.jsxs)("td", { className: "small", children: [x.kind === 'official' ? 'FATF' : x.kind === 'team' ? 'Team' : 'Method', x.source && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u2014 ", /^https:\/\//.test(x.source) ? (0, jsx_runtime_1.jsx)("a", { href: x.source, target: "_blank", rel: "noreferrer", children: "link" }) : x.source] })] }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: x.as_of ? (0, api_1.fmtDay)(x.as_of) : '—' })] }, i)) })] })] }), c.ratings && (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: ["FATF mutual evaluation ratings ", (0, jsx_runtime_1.jsx)(Official, {})] }), children: [(0, jsx_runtime_1.jsxs)("div", { className: "small", children: [c.ratings.report_type, " ", c.ratings.report_date, " by ", c.ratings.body, " \u00B7 FATF file of ", c.ratings.fatf_updated ? (0, api_1.fmtDay)(c.ratings.fatf_updated) : '—', c.ratings.link && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u00B7 ", (0, jsx_runtime_1.jsxs)("a", { href: c.ratings.link, target: "_blank", rel: "noreferrer", children: ["Report ", (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 11 })] })] })] }), (0, jsx_runtime_1.jsx)("div", { className: "row", style: { gap: 2, marginTop: 6 }, children: Object.entries(c.ratings.effectiveness).map(([k, v]) => (0, jsx_runtime_1.jsxs)("span", { className: "small", title: c.ratings.labels[k], children: [k, " ", (0, jsx_runtime_1.jsx)(Chip, { v: v, tone: EFF_TONE })] }, k)) }), c.ratings.key_weak.length > 0 && (0, jsx_runtime_1.jsxs)("p", { className: "small", children: ["Key recommendations rated PC/NC: ", c.ratings.key_weak.map((k) => `${k} (${c.ratings.technical[k]})`).join(', ')] })] }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Team factors", children: [c.factors.length ? c.factors.map((x) => (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginBottom: 4 }, children: [(0, jsx_runtime_1.jsxs)("b", { children: [x.label, ":"] }), " ", x.value, " ", (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: ["\u2014 ", x.source, ", dated ", x.as_of, ", by ", x.entered_by] }), canEdit && (0, jsx_runtime_1.jsx)("button", { className: "btn ghost", onClick: () => del(x.factor), "aria-label": "Remove factor", children: (0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 13 }) })] }, x.factor)) : (0, jsx_runtime_1.jsx)("p", { className: "small muted", children: "None entered yet." }), canEdit ? (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { marginTop: 10 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Factor", children: (0, jsx_runtime_1.jsx)("select", { className: "input", value: f.factor, onChange: e => { const k = e.target.value; setF({ ...f, factor: k, value: m.factors[k].values ? m.factors[k].values[m.factors[k].values.length - 1] : '0' }); }, children: Object.entries(m.factors).map(([k, v]) => (0, jsx_runtime_1.jsx)("option", { value: k, children: v.label }, k)) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Value", children: meta.values ? (0, jsx_runtime_1.jsx)("select", { className: "input", value: f.value, onChange: e => setF({ ...f, value: e.target.value }), children: meta.values.map((v) => (0, jsx_runtime_1.jsx)("option", { children: v }, v)) })
                                                : (0, jsx_runtime_1.jsx)("input", { className: "input", type: "number", min: meta.min, max: meta.max, value: f.value, onChange: e => setF({ ...f, value: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Date of the information", required: true, children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "date", value: f.as_of, onChange: e => setF({ ...f, as_of: e.target.value }) }) })] }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Source you checked", required: true, children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.source, onChange: e => setF({ ...f, source: e.target.value }), placeholder: "Official list name or https:// address" }) }), f.factor === 'team_adjustment' && (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Reason", required: true, children: (0, jsx_runtime_1.jsx)("textarea", { className: "input", rows: 2, value: f.reason, onChange: e => setF({ ...f, reason: e.target.value }) }) }), (0, jsx_runtime_1.jsx)("p", { className: "small muted", children: meta.help }), (0, jsx_runtime_1.jsx)("div", { children: (0, jsx_runtime_1.jsx)("button", { className: "btn primary", onClick: save, children: "Save and recalculate" }) })] }) : (0, jsx_runtime_1.jsx)("p", { className: "small muted", children: "A Reviewer or Admin enters team factors." })] }), c.changes.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "FATF listing history", children: (0, jsx_runtime_1.jsx)(ChangeTable, { rows: c.changes.map((x) => ({ ...x, country: c.name })) }) }), c.history.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Score history (app)", children: c.history.map((h, i) => (0, jsx_runtime_1.jsxs)("div", { className: "small", children: [(0, api_1.fmtDate)(h.changed_at), " \u2014 ", h.previous ?? '—', " \u2192 ", (0, jsx_runtime_1.jsx)("b", { children: h.score }), ": ", h.explanation] }, i)) })] }) });
}
function FatfMonitoring() {
    const [tab, setTab] = (0, react_1.useState)('summary');
    const [ov, setOv] = (0, react_1.useState)(null);
    const [changes, setChanges] = (0, react_1.useState)([]);
    const [job, setJob] = (0, react_1.useState)(null);
    const [open, setOpen] = (0, react_1.useState)(null);
    const [nonce, setNonce] = (0, react_1.useState)(0);
    const [showImport, setShowImport] = (0, react_1.useState)(false);
    const { auth } = (0, auth_1.useAuth)();
    const toast = (0, ui_1.useToast)();
    const load = (0, react_1.useCallback)(async () => { setOv(await api_1.api.get('/fatf/overview')); setChanges(await api_1.api.get('/fatf/changes')); setNonce(n => n + 1); }, []);
    (0, react_1.useEffect)(() => { load(); }, [load]);
    const run = async () => {
        try {
            const j = await api_1.api.post('/fatf/check');
            setJob(j);
            const done = await (0, api_1.waitJob)(j.id, setJob);
            toast(done.status === 'completed' ? 'FATF checked' : (done.error || 'FATF check failed'), done.status === 'completed' ? 'ok' : 'bad');
            if (done.status === 'completed')
                setJob(null);
            load();
        }
        catch (e) {
            toast(e.message, 'bad');
        }
    };
    if (!ov)
        return (0, jsx_runtime_1.jsx)(ui_1.Spinner, {});
    return (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 14 }, children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Landmark, { size: 20 }), "FATF Monitoring"] }), desc: "Official FATF lists and publications, checked once a day, with this application\u2019s own country risk scores shown separately.", actions: (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: () => setShowImport(v => !v), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileUp, { size: 14 }), "Import saved pages (optional)"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: run, disabled: job && ['queued', 'running'].includes(job.status), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.RefreshCw, { size: 14 }), "Check FATF now"] })] }) }), job && job.status !== 'completed' && (0, jsx_runtime_1.jsx)("div", { style: { marginBottom: 12 }, children: (0, jsx_runtime_1.jsx)(ui_1.JobPanel, { job: job }) }), ov.outdated && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "warn", title: ov.last_success ? 'FATF data is out of date' : 'FATF has not been checked yet', children: [ov.last_success ? `The last successful check was ${ov.days_since_success} days ago.` : 'No FATF list has been verified on this computer yet.', " Scores are marked \u201CNot fully assessed\u201D until a check succeeds. Daily checks run while the application is open; to check without opening it, use CHECK_FATF_DAILY.bat (see the user guide). If fatf-gafi.org blocks the automatic check, the application uses FinCEN\u2019s report of the FATF decisions instead."] }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { margin: '10px 0' }, children: [(0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "bad", children: ["Black list: ", ov.counts.black] }), (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "warn", children: ["Grey list: ", ov.counts.grey] }), (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "info", children: ["Removed: ", ov.counts.removed] }), (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: ["Last verified: ", ov.last_success ? (0, api_1.fmtDate)(ov.last_success.started_at) + (ov.last_success.detail?.method === 'import' ? ' (saved pages)' : ov.last_success.detail?.method === 'fincen' ? ' (automatic, via FinCEN)' : ' (automatic)') : 'never', " \u00B7 Scores: methodology ", ov.methodology_version] })] }), ov.last_success?.detail?.method === 'fincen' && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", title: "Lists updated automatically from FinCEN", children: "fatf-gafi.org blocks automated access (an anti-bot browser check that the application does not get around), so the lists come from FinCEN\u2019s (U.S. Treasury) report of each FATF plenary decision, published on the same day. They are still FATF\u2019s decisions; each country shows where its status came from. FATF guidance and reports cannot be collected automatically while the block lasts." }), ov.statement_stale && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "warn", title: "The latest FATF statement on record may be out of date", children: ["The newest statement recorded is from ", (0, api_1.fmtDay)(ov.latest_statement), ". FATF meets in February, June and October \u2014 a later decision may not be reflected yet."] }), showImport && (0, jsx_runtime_1.jsx)(ImportStatements, { blocked: !!ov.last_check?.detail?.blocked, onDone: load }), (0, jsx_runtime_1.jsx)(ui_1.Tabs, { value: tab, onChange: setTab, tabs: [{ key: 'summary', label: 'Daily summary' }, { key: 'pubs', label: 'Guidance & Publications' }, { key: 'grey', label: 'Grey List' },
                    { key: 'black', label: 'Black List' }, { key: 'ratings', label: 'Mutual Evaluation Ratings' }, { key: 'scores', label: 'Country Risk Scores' }, { key: 'method', label: 'Methodology' }] }), (0, jsx_runtime_1.jsxs)("div", { style: { marginTop: 12 }, children: [tab === 'summary' && (0, jsx_runtime_1.jsx)(Summary, { ov: ov, reload: load }), tab === 'pubs' && (0, jsx_runtime_1.jsx)(Publications, {}), (tab === 'grey' || tab === 'black') && (0, jsx_runtime_1.jsx)(ListTab, { listing: tab, onOpen: setOpen, changes: changes }), tab === 'ratings' && (0, jsx_runtime_1.jsx)(MutualEvaluations, {}), tab === 'scores' && (0, jsx_runtime_1.jsx)(Scores, { onOpen: setOpen }), tab === 'method' && (0, jsx_runtime_1.jsx)(Methodology, {})] }, nonce), open && (0, jsx_runtime_1.jsx)(CountryModal, { code: open, onClose: () => setOpen(null), canEdit: (0, auth_1.roleAtLeast)(auth?.user, 'Reviewer'), onSaved: () => setNonce(n => n + 1) })] });
}

},
"pages/GroupReview":function(require,exports,module){
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.GroupReview = GroupReview;
exports.BirthEvidence = BirthEvidence;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const api_1 = require("api");
const ui_1 = require("ui");
const actions = {
    request: ['Request evidence', 'Record one follow-up for the selected records. They stay open and no message is sent.'],
    reuse: ['Previous exclusions', 'Check that each earlier exclusion still applies. Select only records you have verified.'],
    verify_dob: ['Verify different birth dates', 'Select only records you can exclude using the original dates and independent evidence. A different birth date alone is inconclusive.'],
};
const details = {
    full: 'Only the full name or alias agrees. A matching identifier is still needed.',
    partial: 'Some parts of the name agree. Check additional names and identifiers together.',
    priority: 'These records contain sensitive terms or research findings. Check them individually before deciding.',
    different: 'The evidence contains differences that need investigation.',
    other: 'The reported names need further verification.'
};
function GroupReview({ c, onDone, onClose, onPick }) {
    const available = c.candidates.filter((k) => k.triage.action);
    const count = (a) => available.filter((k) => k.triage.action === a).length;
    const [action, choose] = (0, react_1.useState)(count('reuse') ? 'reuse' : count('verify_dob') ? 'verify_dob' : 'request');
    const [code, group] = (0, react_1.useState)('');
    const [selected, select] = (0, react_1.useState)([]);
    const [note, write] = (0, react_1.useState)('');
    const [source, cite] = (0, react_1.useState)('');
    const [confirm, check] = (0, react_1.useState)(false);
    const [busy, wait] = (0, react_1.useState)(false);
    const [error, issue] = (0, react_1.useState)('');
    const candidates = available.filter((k) => k.triage.action === action);
    const groups = Array.from(new Set(candidates.map((k) => k.triage.code)))
        .sort((a, b) => candidates.filter((k) => k.triage.code === b).length - candidates.filter((k) => k.triage.code === a).length);
    const active = code || groups[0];
    const batch = action === 'request' ? candidates.filter((k) => k.triage.code === active) : candidates;
    const reset = () => { select([]); write(''); check(false); cite(''); issue(''); };
    const submit = async () => {
        if (busy)
            return;
        wait(true);
        issue('');
        try {
            const r = await api_1.api.post('/cases/' + c.id + '/group-review', { ids: selected, snapshot: c.triage.snapshot, action, rationale: note, source, confirm });
            await onDone((action === 'request' ? r.count + ' follow-ups recorded. All remain open.' : r.excluded + ' excluded.') + (r.awaiting ? ' ' + r.awaiting + ' awaiting supervisor review.' : ''));
        }
        catch (e) {
            issue(e.message);
        }
        finally {
            wait(false);
        }
    };
    return (0, jsx_runtime_1.jsx)(ui_1.Modal, { wide: true, title: "Review a group", onClose: () => { if (!busy)
            onClose(); }, children: !available.length ? (0, jsx_runtime_1.jsx)("p", { children: "No group actions available. Open a record to review new evidence, existing decisions or drafts." }) :
            (0, jsx_runtime_1.jsxs)("fieldset", { className: "decision-form col", disabled: busy, children: [(0, jsx_runtime_1.jsx)("div", { className: "row", children: ['reuse', 'verify_dob', 'request'].filter(a => count(a)).map(a => (0, jsx_runtime_1.jsxs)("button", { className: 'btn sm ' + (action === a ? 'primary' : ''), onClick: () => { choose(a); group(''); reset(); }, children: [actions[a][0], " (", count(a), ")"] }, a)) }), action === 'request' && (0, jsx_runtime_1.jsxs)("label", { className: "col", children: ["Which records need evidence?", (0, jsx_runtime_1.jsx)("select", { className: "input", value: active, onChange: e => { group(e.target.value); reset(); }, children: groups.map(g => {
                                    const rows = candidates.filter((k) => k.triage.code === g);
                                    return (0, jsx_runtime_1.jsxs)("option", { value: g, children: [rows[0].triage.title, " (", rows.length, ")"] }, g);
                                }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "small", children: [action === 'request' && details[active], " ", actions[action][1]] }), (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsxs)("b", { children: [selected.length, " of ", batch.length, " selected"] }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), action === 'request' && (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => { select(batch.map((k) => k.id)); check(false); }, children: "Select group" }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => { select([]); check(false); }, children: "Deselect all" })] }), (0, jsx_runtime_1.jsx)("div", { className: "batch-table", children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Include" }), (0, jsx_runtime_1.jsx)("th", { children: "Record" }), (0, jsx_runtime_1.jsx)("th", { children: "Source" }), (0, jsx_runtime_1.jsx)("th", { children: action === 'reuse' ? 'Previous rationale' : action === 'verify_dob' ? 'Birth dates' : 'Listing details' })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: batch.map((k) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("input", { "aria-label": 'Include record ' + k.seq, type: "checkbox", checked: selected.includes(k.id), onChange: e => { select(e.target.checked ? [...selected, k.id] : selected.filter(i => i !== k.id)); check(false); } }) }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsxs)("button", { className: "pg", onClick: () => onPick(k), children: ["#", k.seq, " ", k.name] }), k.triage.sensitive && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "warn", children: "Priority" })] }), (0, jsx_runtime_1.jsxs)("td", { children: [k.document_name || 'Manual', " ", k.pages?.length ? 'p. ' + k.pages.join(', ') : '', (0, jsx_runtime_1.jsx)("br", {}), k.attributes.reference_id?.[0]?.value] }), (0, jsx_runtime_1.jsx)("td", { children: action === 'reuse' ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [k.prior_clearance.case_ref, " \u00B7 ", k.prior_clearance.rationale] }) : action === 'verify_dob' ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["Customer ", c.profile.dob, " \u00B7 Listed ", k.attributes.dob[0].value, (0, jsx_runtime_1.jsx)("br", {}), k.attributes.dob[0].evidence] }) : k.attributes.reason_listed?.[0]?.value || k.triage.title })] }, k.id)) })] }) }), action === 'verify_dob' && (0, jsx_runtime_1.jsxs)("label", { children: ["Independent evidence reference", (0, jsx_runtime_1.jsx)("input", { className: "input", value: source, maxLength: 500, onChange: e => { cite(e.target.value); check(false); }, placeholder: "Document name and relevant pages" })] }), (0, jsx_runtime_1.jsxs)("label", { children: [action === 'request' ? 'What evidence is needed and who will obtain it?' : 'What rules out this customer for every selected record?', (0, jsx_runtime_1.jsx)("textarea", { className: "input", value: note, rows: 2, maxLength: 4000, onChange: e => { write(e.target.value); check(false); }, placeholder: "Enter at least 20 characters" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: confirm, onChange: e => check(e.target.checked) }), action === 'request' ? 'I confirm this follow-up applies to every selected record.' : 'I verified the evidence for each selected person and confirm these exclusions.'] }), error && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: error }), (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("span", { className: "muted small", children: "Normal approval rules apply to each record." }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", disabled: !selected.length || !confirm || note.trim().length < 20 || (action === 'verify_dob' && source.trim().length < 8), onClick: submit, children: busy ? 'Saving…' : (action === 'request' ? 'Record follow-up' : 'Submit exclusions') + ' (' + selected.length + ')' })] })] }) });
}
function BirthEvidence({ c, onDone, onClose }) {
    const [csv, read] = (0, react_1.useState)('');
    const [preview, set] = (0, react_1.useState)();
    const [busy, wait] = (0, react_1.useState)(false);
    const [error, issue] = (0, react_1.useState)('');
    const url = '/cases/' + c.id + '/birth-evidence';
    const upload = async (file) => {
        issue('');
        wait(true);
        try {
            if (file) {
                set(undefined);
                if (file.size > 4000000)
                    throw new Error('Choose a CSV smaller than 4 MB.');
                const content = await file.text();
                read(content);
                set(await api_1.api.post(url, { csv: content, snapshot: c.triage.snapshot }));
            }
            else {
                const r = await api_1.api.post(url, { csv, snapshot: c.triage.snapshot, token: preview.token, confirm: true });
                await onDone('Compared ' + r.count + ' verified dates. No final decisions were made.');
            }
        }
        catch (e) {
            issue(e.message);
        }
        finally {
            wait(false);
        }
    };
    return (0, jsx_runtime_1.jsx)(ui_1.Modal, { wide: true, title: "Check birth dates together", onClose: () => { if (!busy)
            onClose(); }, children: (0, jsx_runtime_1.jsxs)("fieldset", { className: "decision-form col", disabled: busy, children: [(0, jsx_runtime_1.jsx)("p", { children: "Use a trusted source that gives the listed person\u2019s date of birth. The template includes open records with a unique provider reference and no birth date. Keep the file in approved storage." }), (0, jsx_runtime_1.jsx)("div", { children: (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => (0, api_1.download)(url, 'AML_birth_evidence.csv').catch(e => issue(e.message)), children: "Download CSV template" }) }), (0, jsx_runtime_1.jsx)("p", { children: "Keep Record, Reference and Key unchanged. Fill in Birth_date as YYYY-MM-DD and Source with a document or page reference. Leave both blank for unknown dates. Save as UTF-8 CSV." }), (0, jsx_runtime_1.jsxs)("label", { children: ["Preview completed file", (0, jsx_runtime_1.jsx)("input", { type: "file", className: "input", accept: ".csv", onChange: e => { const f = e.target.files?.[0]; if (f)
                                void upload(f); e.target.value = ''; } })] }), preview && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("div", { className: "batch-table", children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Record" }), (0, jsx_runtime_1.jsx)("th", { children: "Birth date" }), (0, jsx_runtime_1.jsx)("th", { children: "Source" }), (0, jsx_runtime_1.jsx)("th", { children: "Comparison" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: preview.rows.map((r) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsxs)("td", { children: ["#", r.seq, " ", r.name] }), (0, jsx_runtime_1.jsx)("td", { children: r.dob }), (0, jsx_runtime_1.jsx)("td", { children: r.source }), (0, jsx_runtime_1.jsx)("td", { children: r.status })] }, r.seq)) })] }) }), (0, jsx_runtime_1.jsx)("div", { children: "Verify each date against the cited source. This saves the new evidence and reopens any affected follow-up for comparison." }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: () => upload(), children: ["Confirm verified dates and recheck (", preview.rows.length, ")"] })] }), busy && (0, jsx_runtime_1.jsx)("div", { role: "status", children: "Checking records\u2026" }), error && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: error })] }) });
}

},
"pages/IdentityReview":function(require,exports,module){
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdentityFiles = IdentityFiles;
exports.CaseCheck = CaseCheck;
exports.ResolutionPanel = ResolutionPanel;
exports.ResolutionSettings = ResolutionSettings;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const api_1 = require("api");
const ui_1 = require("ui");
const App_1 = require("App");
const auth_1 = require("auth");
const disclosure_1 = require("disclosure");
const docs = ['National ID front', 'National ID back', 'National ID both sides', 'Passport', 'Residence permit', 'Government ID', 'Customer photo', 'Source photo'];
const labels = { full_name: 'Legal name', dob: 'Birth date', father_name: 'Father’s name', mother_name: 'Mother’s name', place_of_birth: 'Birthplace', birth_country: 'Birth country', nationalities: 'Nationality', address: 'Address', residence_country: 'Residence country', number: 'Document number', gender: 'Gender', occupation: 'Occupation' };
const language = { eng: 'English', ell: 'Greek', hin: 'Hindi', urd: 'Urdu', ara: 'Arabic', rus: 'Russian', fra: 'French', deu: 'German', spa: 'Spanish', ben: 'Bengali', chi_sim: 'Chinese', 'eng+hin': 'English and Hindi', 'eng+urd': 'English and Urdu', 'eng+ara': 'English and Arabic' };
const at = (s) => new Date(s).toLocaleString();
const base = (c) => '/cases/' + c.id;
const explain = (r) => r.checked + ' records checked. ' + r.automatic + ' automatically excluded. ' + r.awaiting + ' awaiting approval.' + (r.reopened ? ' ' + r.reopened + ' reopened.' : '');
function SecureImage({ url, alt }) {
    const [src, set] = (0, react_1.useState)('');
    const [err, error] = (0, react_1.useState)('');
    (0, react_1.useEffect)(() => {
        let live = true, link = '';
        set('');
        error('');
        api_1.api.raw(url).then(r => r.blob()).then(blob => { if (live) {
            link = URL.createObjectURL(blob);
            set(link);
        } }).catch(e => { if (live)
            error(e.message); });
        return () => { live = false; if (link)
            URL.revokeObjectURL(link); };
    }, [url]);
    return err ? (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: err }) : src ? (0, jsx_runtime_1.jsx)("img", { src: src, style: { width: '100%', maxHeight: 280, objectFit: 'contain' }, alt: alt }) : (0, jsx_runtime_1.jsx)(ui_1.Spinner, {});
}
function IdentityFiles({ c, close, changed, initial }) {
    const [files, list] = (0, react_1.useState)([]);
    const [kind, pick] = (0, react_1.useState)('National ID front');
    const [lang, setLang] = (0, react_1.useState)('eng');
    const [url, setUrl] = (0, react_1.useState)('');
    const [kid, select] = (0, react_1.useState)(initial || '');
    const [busy, wait] = (0, react_1.useState)(false);
    const [error, issue] = (0, react_1.useState)('');
    const [focus, show] = (0, react_1.useState)();
    const [used, useFiles] = (0, react_1.useState)([]);
    const [values, set] = (0, react_1.useState)({});
    const [selected, tick] = (0, react_1.useState)([]);
    const [type, chooseType] = (0, react_1.useState)('National ID');
    const [confirm, verify] = (0, react_1.useState)(false);
    const path = base(c) + '/identity';
    const load = () => api_1.api.get(path).then(x => list(x)).catch(e => issue(e.message));
    (0, react_1.useEffect)(() => { void load(); }, [c.id]);
    const active = files.find(f => f.id === focus);
    const customer = files.find(f => f.kind === 'Customer photo');
    const photos = files.filter(f => f.kind === 'Source photo' && (!initial || f.candidate_id === initial));
    const photo = kind.endsWith('photo');
    const open = (items) => {
        const v = {};
        for (const f of items)
            for (const [k, rows] of Object.entries(f.fields))
                if (!v[k])
                    v[k] = rows[0].value;
        set(v);
        tick([]);
        verify(false);
        useFiles(items.map(f => f.id));
        show(items[0].id);
        chooseType(items[0].kind.startsWith('National ID') ? 'National ID' : items[0].kind === 'Government ID' ? 'Other' : items[0].kind);
    };
    const upload = async (raw) => {
        if (!raw?.length)
            return;
        const arr = Array.from(raw);
        if (arr.length > (kind === 'National ID both sides' ? 2 : 1) || arr.some(f => f.size > 12 * 1024 * 1024)) {
            issue('Choose one file up to 12 MB, or up to two files for both sides.');
            return;
        }
        const uploaded = [];
        issue('');
        wait(true);
        try {
            for (const f of arr) {
                const body = new FormData();
                body.append('file', f);
                body.append('kind', kind);
                body.append('language', lang);
                if (kind === 'Source photo') {
                    body.append('source', url);
                    body.append('candidate_id', kid);
                }
                uploaded.push(await api_1.api.post(path, body));
            }
            if (!photo)
                open(uploaded);
            else
                show(undefined);
        }
        catch (e) {
            issue(e.message);
        }
        finally {
            await load();
            wait(false);
        }
    };
    const save = async () => {
        issue('');
        wait(true);
        try {
            await api_1.api.post(path + '/apply', { confirm, assets: used, profile_key: c.resolution.profile_key, number_type: type, values: Object.fromEntries(selected.map(k => [k, values[k]])) });
            changed();
        }
        catch (e) {
            issue(e.message);
        }
        finally {
            wait(false);
        }
    };
    const readPdf = async (id) => {
        try {
            const data = await api_1.api.raw(path + '/' + id + '/file');
            const href = URL.createObjectURL(await data.blob());
            const link = document.createElement('a');
            link.href = href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.click();
            setTimeout(() => URL.revokeObjectURL(href), 120000);
        }
        catch (e) {
            issue(e.message);
        }
    };
    return (0, jsx_runtime_1.jsx)(ui_1.Modal, { title: 'Identity evidence · ' + c.profile.full_name, wide: true, onClose: () => { if (!busy)
            close(); }, children: (0, jsx_runtime_1.jsxs)("fieldset", { className: "decision-form col", disabled: busy, children: [c.status !== 'Closed' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("div", { className: "small", children: "Optional. Use authorised documents only. Review every field against the original. Photos stay local and never change a score." }), (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsxs)("label", { children: ["Document", (0, jsx_runtime_1.jsx)("select", { className: "input", value: kind, onChange: e => pick(e.target.value), children: docs.map(v => (0, jsx_runtime_1.jsx)("option", { children: v }, v)) })] }), !photo && (0, jsx_runtime_1.jsxs)("label", { children: ["OCR language", (0, jsx_runtime_1.jsx)("select", { className: "input", value: lang, onChange: e => setLang(e.target.value), children: Object.entries(language).map(([v, n]) => (0, jsx_runtime_1.jsx)("option", { value: v, children: String(n) }, v)) })] }), kind === 'Source photo' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("label", { children: ["Listed person", (0, jsx_runtime_1.jsxs)("select", { className: "input", value: kid, onChange: e => select(e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Select a record" }), c.candidates.map((k) => (0, jsx_runtime_1.jsxs)("option", { value: k.id, children: ["#", k.seq, " ", k.name] }, k.id))] })] }), (0, jsx_runtime_1.jsxs)("label", { children: ["Original photo link", (0, jsx_runtime_1.jsx)("input", { className: "input", type: "url", placeholder: "https://", value: url, onChange: e => setUrl(e.target.value) })] })] }), (0, jsx_runtime_1.jsxs)("label", { className: "file-pick", children: ["Add ", kind === 'National ID both sides' ? 'both sides' : 'file', (0, jsx_runtime_1.jsx)("input", { type: "file", accept: photo ? 'image/png,image/jpeg,image/webp' : 'application/pdf,image/png,image/jpeg,image/webp', multiple: kind === 'National ID both sides', disabled: kind === 'Source photo' && (!kid || !url), onChange: e => { void upload(e.target.files); e.target.value = ''; } })] })] }), (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: ["JPEG, PNG, WebP ", photo ? '' : 'or PDF · up to four pages ', "\u00B7 12 MB per file. OCR needs a matching Windows or Tesseract language pack."] })] }), busy && (0, jsx_runtime_1.jsxs)("div", { role: "status", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Processing evidence locally\u2026"] }), error && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: error }), (0, jsx_runtime_1.jsx)("div", { className: "row", children: files.filter(f => !f.kind.endsWith('photo')).map(f => (0, jsx_runtime_1.jsxs)("button", { className: 'btn sm ' + (used.includes(f.id) && focus ? 'primary' : ''), onClick: () => open([f]), children: [f.kind, " \u00B7 #", f.id] }, f.id)) }), active && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [files.filter(f => used.includes(f.id)).map(f => (0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsxs)("b", { children: [f.kind, " \u00B7 #", f.id] }), (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: [f.methods.join(' · '), " \u00B7 ", at(f.at)] }), f.mime === 'application/pdf' && (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => readPdf(f.id), children: "View PDF" })] }), f.mime !== 'application/pdf' && (0, jsx_runtime_1.jsx)(SecureImage, { url: path + '/' + f.id + '/file', alt: f.kind }), f.notes.map((v) => (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: v }, v))] }, f.id)), (0, jsx_runtime_1.jsx)("div", { className: "compare-wrap", children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Use" }), (0, jsx_runtime_1.jsx)("th", { children: "Field" }), (0, jsx_runtime_1.jsx)("th", { children: "Current customer" }), (0, jsx_runtime_1.jsx)("th", { children: "Verified value" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: Object.keys(labels).filter(k => values[k] !== undefined).map(k => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("input", { "aria-label": 'Use ' + labels[k], type: "checkbox", checked: selected.includes(k), onChange: e => { tick(e.target.checked ? [...selected, k] : selected.filter(v => v !== k)); verify(false); } }) }), (0, jsx_runtime_1.jsxs)("td", { children: [labels[k], k === 'number' && (0, jsx_runtime_1.jsx)("select", { className: "input", value: type, onChange: e => { chooseType(e.target.value); verify(false); }, children: ['Passport', 'National ID', 'Residence permit', 'Other'].map(t => (0, jsx_runtime_1.jsx)("option", { children: t }, t)) })] }), (0, jsx_runtime_1.jsx)("td", { children: k === 'number' ? c.profile.id_numbers?.map((x) => x.type + ' •••' + x.number.slice(-4)).join(', ') || '—' : String(c.profile[k] || '—') }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)("input", { className: "input", "aria-label": labels[k], autoComplete: "off", value: values[k] || '', onChange: e => { set({ ...values, [k]: e.target.value }); verify(false); } }), files.filter(f => used.includes(f.id)).flatMap(f => (f.fields[k] || []).map((v) => (0, jsx_runtime_1.jsxs)("button", { className: "pg", onClick: () => { set({ ...values, [k]: v.value }); verify(false); }, children: ["#", f.id, " ", v.source, " \u00B7 ", v.value] }, f.id + v.value)))] })] }, k)) })] }) }), c.status !== 'Closed' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("select", { className: "input", "aria-label": "Add missing field", value: "", onChange: e => { if (e.target.value)
                                        set({ ...values, [e.target.value]: '' }); }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Add a field from the original\u2026" }), Object.keys(labels).filter(k => values[k] === undefined).map(k => (0, jsx_runtime_1.jsx)("option", { value: k, children: labels[k] }, k))] }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: confirm, onChange: e => verify(e.target.checked) }), "I checked the selected fields against the original. Changes reopen previous decisions for review."] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", disabled: !selected.length || !confirm, onClick: save, children: ["Use verified fields and recheck (", selected.length, ")"] })] })] }), (customer || photos.length > 0) && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("h3", { children: "Visual comparison" }), (0, jsx_runtime_1.jsxs)("div", { className: "grid g2", children: [(0, jsx_runtime_1.jsxs)("div", { children: ["Latest customer photo", customer ? (0, jsx_runtime_1.jsx)(SecureImage, { url: path + '/' + customer.id + '/file', alt: "Customer" }) : (0, jsx_runtime_1.jsx)("p", { children: "Not supplied" })] }), (0, jsx_runtime_1.jsx)("div", { children: photos.length === 0 ? 'Add a source photo to compare.' : photos.map(f => (0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsxs)("a", { href: f.source, target: "_blank", rel: "noopener noreferrer", children: ["Original source \u00B7 record #", c.candidates.find((k) => k.id === f.candidate_id)?.seq] }), (0, jsx_runtime_1.jsx)(SecureImage, { url: path + '/' + f.id + '/file', alt: "Public source" }), f.near_copy && (0, jsx_runtime_1.jsx)("span", { className: "small", children: "Possible copy of the same image. Verify provenance." })] }, f.id)) })] }), (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: "Only image layout is compared for possible duplicate files. Review manually. No facial recognition or public image upload." })] })] }) });
}
function CaseCheck({ c, refresh }) {
    const { auth } = (0, auth_1.useAuth)();
    const disclose = (0, disclosure_1.useDisclose)();
    const [dialog, open] = (0, react_1.useState)(false);
    const [busy, wait] = (0, react_1.useState)('');
    const [note, set] = (0, react_1.useState)('');
    const [err, error] = (0, react_1.useState)('');
    const [ref, cite] = (0, react_1.useState)('');
    const [doc, choose] = (0, react_1.useState)('');
    const [confirmed, check] = (0, react_1.useState)(false);
    const r = c.resolution;
    const canEdit = c.status !== 'Closed';
    const launch = async (action) => {
        set('');
        error('');
        wait(action);
        try {
            if (action === 'search') {
                const id = await disclose('customer_research', c.id, { token: r.search_token });
                if (!id)
                    return;
                const job = await api_1.api.post(base(c) + '/customer-research', { disclosure_id: id, token: r.search_token });
                const done = await (0, api_1.waitJob)(job.id, j => wait(j.message || 'Checking public sources…'));
                if (done.status !== 'completed')
                    throw new Error(done.error || 'Search interrupted. Try again.');
                set('Search finished. Review each original source.');
            }
            else {
                const res = await api_1.api.post(base(c) + '/resolution/' + action, action === 'verify' ? { document: Number(doc) || null, source: ref, confirmed, scheme: r.scheme, profile_key: r.profile_key, sha256: c.documents.find((d) => d.id === Number(doc))?.sha256 } : {});
                set(explain(res) + ' ' + res.blockers.slice(0, 3).join(' '));
                check(false);
                cite('');
            }
            refresh();
        }
        catch (e) {
            error(e.message);
        }
        finally {
            wait('');
        }
    };
    (0, react_1.useEffect)(() => {
        let live = true;
        api_1.api.get('/jobs').then((jobs) => {
            const job = Array.isArray(jobs) && jobs.find((j) => j.case_id === c.id && j.kind === 'customer_research');
            if (job && live) {
                wait('Searching public sources…');
                (0, api_1.waitJob)(job.id, j => { if (live)
                    wait(j.message || 'Searching…'); }).then(done => {
                    if (live) {
                        wait('');
                        if (done.status !== 'completed')
                            error(done.error || 'Search incomplete.');
                        refresh();
                    }
                }).catch((e) => { if (live) {
                    wait('');
                    error(e.message);
                } });
            }
        }).catch(() => { });
        return () => { live = false; };
    }, [c.id]);
    if (!r)
        return null;
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Identity and public checks", children: [(0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: r.local?.complete && !r.local?.stale && !r.local?.hits ? 'ok' : 'warn', children: !r.local ? 'Lists not checked' : r.local.stale ? 'Recheck lists' : r.local.hits ? r.local.hits + ' list hits' : r.local.complete ? 'Local lists checked' : 'List coverage incomplete' }), (0, jsx_runtime_1.jsx)("span", { className: "small", children: r.search.unfinished ? 'Search unfinished · retry if interrupted' : r.search.stale ? 'Search needs updating' : r.search.at ? (r.search.leads + ' public leads · ' + (r.search.complete ? 'Search finished' : 'Partial coverage')) : 'Public search not run' })] }), canEdit && (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("button", { className: "btn sm", disabled: !!busy, onClick: () => launch('run'), children: "Recheck case" }), c.subject_type === 'individual' && (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => open(true), children: ["ID and photos ", r.assets ? '(' + r.assets + ')' : '· optional'] }), r.search_token && (0, jsx_runtime_1.jsx)("button", { className: "btn sm", disabled: !!busy, onClick: () => launch('search'), children: "Search public sources" }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => (0, App_1.go)('sanctions/' + c.id), children: "Check lists" })] }), !canEdit && r.assets > 0 && (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => open(true), children: "View identity files" }), busy && (0, jsx_runtime_1.jsxs)("div", { role: "status", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " ", busy === 'run' || busy === 'verify' ? 'Checking records…' : busy] }), note && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", children: note }), err && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: err }), (0, jsx_runtime_1.jsxs)("details", { className: "section", children: [(0, jsx_runtime_1.jsx)("summary", { children: "Coverage and sources" }), (0, jsx_runtime_1.jsxs)("div", { className: "inner small", children: [(0, jsx_runtime_1.jsx)("p", { children: r.local?.summary || 'Run a local recheck or open Sanctions.' }), !r.search_token && (0, jsx_runtime_1.jsx)("p", { children: "No live search is available for this profile. Check privacy settings, demo mode, the name and configured sources." }), r.search.at && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("b", { children: ["Customer search \u00B7 ", at(r.search.at)] }), Object.entries(r.search.sources || {}).map(([name, v]) => (0, jsx_runtime_1.jsxs)("p", { children: [name, " \u00B7 ", v.status, " \u00B7 ", v.results, (0, jsx_runtime_1.jsx)("br", {}), (0, jsx_runtime_1.jsx)("span", { className: "muted", children: r.search.queries[name]?.join(' · ') })] }, name)), (r.search.items || []).map((v) => (0, jsx_runtime_1.jsxs)("p", { children: [(0, jsx_runtime_1.jsx)("a", { href: v.url, rel: "noreferrer", target: "_blank", children: v.title }), " \u00B7 ", v.source, " \u00B7 unverified", v.links?.map((link) => (0, jsx_runtime_1.jsxs)("button", { className: "pg", onClick: () => (0, App_1.go)('match/' + c.id + '?c=' + link.candidate_id), children: ["#", link.seq, " \u00B7 ", link.fields.join(', ')] }, link.candidate_id))] }, v.id))] }), (0, jsx_runtime_1.jsx)("p", { children: "Search results are leads. Missing results do not exclude an identity." })] })] }), r.automatic && canEdit && (0, auth_1.roleAtLeast)(auth.user, 'Reviewer') && (0, jsx_runtime_1.jsxs)("details", { className: "section", children: [(0, jsx_runtime_1.jsx)("summary", { children: "Verify sources for automatic exclusions" }), (0, jsx_runtime_1.jsxs)("div", { className: "inner col", children: [(0, jsx_runtime_1.jsxs)("p", { children: ["Review originals for permanent national identifiers issued under ", r.scheme, ". Verify customer details first. Only use an independent official report for listed people."] }), (0, jsx_runtime_1.jsxs)("select", { className: "input", value: doc, onChange: e => { choose(e.target.value); check(false); cite(''); }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Customer ID and date of birth" }), c.documents.map((d) => (0, jsx_runtime_1.jsx)("option", { value: d.id, children: d.filename }, d.id))] }), (0, jsx_runtime_1.jsx)("input", { className: "input", placeholder: "Issuing authority and evidence reference", value: ref, onChange: e => { cite(e.target.value); check(false); } }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: confirmed, onChange: e => check(e.target.checked) }), "I verified the original, record boundaries, birth dates and permanent identifier scheme. I authorise the configured rules to run."] }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", disabled: !!busy || !confirmed || ref.trim().length < 8, onClick: () => launch('verify'), children: "Verify source and evaluate" })] })] })] }), dialog && (0, jsx_runtime_1.jsx)(IdentityFiles, { c: c, close: () => { open(false); refresh(); }, changed: () => { open(false); refresh(); } })] });
}
function ResolutionPanel({ c, k, evidence, refresh }) {
    const [show, open] = (0, react_1.useState)(false);
    const [log, history] = (0, react_1.useState)([]);
    const [err, error] = (0, react_1.useState)('');
    const [reason, write] = (0, react_1.useState)('');
    const [loaded, done] = (0, react_1.useState)(false);
    const x = k.resolution;
    if (!x)
        return null;
    const path = base(c) + '/candidates/' + k.id;
    const refs = (c.resolution.search.items || []).filter((i) => i.links?.some((l) => l.candidate_id === k.id));
    const reopen = async () => {
        try {
            const item = await api_1.api.post(path + '/reopen', { decision_id: k.decision.id, reason });
            refresh(item);
        }
        catch (e) {
            error(e.message);
        }
    };
    return (0, jsx_runtime_1.jsxs)("section", { className: "card context-panel", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("h3", { children: "Identity evidence" }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "info", children: ["Agreement ", x.grade, " / 4"] })] }), (0, jsx_runtime_1.jsx)("p", { children: x.explanation }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => (0, api_1.download)(base(c) + '/report?format=pdf&candidates=' + k.id, 'Evidence.pdf').catch(e => error(e.message)), children: "Download evidence report" }), err && !loaded && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: err }), x.comparisons.length > 0 && (0, jsx_runtime_1.jsx)("div", { className: "compare-wrap", children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Detail" }), (0, jsx_runtime_1.jsx)("th", { children: "Customer" }), (0, jsx_runtime_1.jsx)("th", { children: "Listed person" }), (0, jsx_runtime_1.jsx)("th", { children: "Interpretation" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: x.comparisons.map((v) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: v.label }), (0, jsx_runtime_1.jsx)("td", { children: v.customer || '—' }), (0, jsx_runtime_1.jsxs)("td", { children: [v.listed || '—', " ", v.evidence.map((s, i) => s.page ? (0, jsx_runtime_1.jsxs)("button", { className: "pg", onClick: () => evidence(k.document_id, s.page, s.quote), children: ["p.", s.page] }, i) : null)] }), (0, jsx_runtime_1.jsx)("td", { children: v.why })] }, v.key)) })] }) }), x.timeline.map((v, i) => (0, jsx_runtime_1.jsxs)("div", { className: "next-action", children: [(0, jsx_runtime_1.jsxs)("b", { children: [v.date, " \u00B7 ", Number(v.age) < 0 ? 'Before birth' : 'Age ' + v.age] }), v.description, " ", v.basis, " ", v.page && (0, jsx_runtime_1.jsxs)("button", { className: "pg", onClick: () => evidence(k.document_id, v.page, v.quote), children: ["p.", v.page] })] }, i)), refs.length > 0 && (0, jsx_runtime_1.jsxs)("details", { children: [(0, jsx_runtime_1.jsxs)("summary", { children: [refs.length, " related public leads"] }), refs.map((v) => (0, jsx_runtime_1.jsxs)("p", { children: [(0, jsx_runtime_1.jsx)("a", { href: v.url, target: "_blank", rel: "noreferrer", children: v.title }), " \u00B7 ", v.source, " \u00B7 unverified"] }, v.id))] }), (0, jsx_runtime_1.jsxs)("details", { className: "section", onToggle: e => { if (e.currentTarget.open && !loaded) {
                    done(true);
                    api_1.api.get(path + '/resolution').then(history).catch(e => error(e.message));
                } }, children: [(0, jsx_runtime_1.jsx)("summary", { children: "Rules, history and overrides" }), (0, jsx_runtime_1.jsxs)("div", { className: "inner small", children: [(0, jsx_runtime_1.jsx)("p", { children: "Agreement ranges from 0 to 4. A name alone scores 1, supporting details 2, one strong identifier 3 and two or more 4. This measures agreement, not probability. Contradictions and source quality are checked separately." }), log.map(v => (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("b", { children: [at(v.at), " \u00B7 ", v.actor || v.by] }), " ", v.data.trigger || v.kind, v.data.record && (0, jsx_runtime_1.jsxs)("p", { children: [v.data.record.evaluation.label, " \u00B7 ", v.data.record.evaluation.explanation, " \u00B7 ", v.data.version, " \u00B7 Minimum year gap ", v.data.policy.year_gap, " \u00B7 Required differences ", v.data.policy.min_conflicts, (0, jsx_runtime_1.jsx)("br", {}), v.data.blockers.join(' ')] }), v.data.reason && (0, jsx_runtime_1.jsx)("p", { children: v.data.reason }), v.data.record?.manual_reason && (0, jsx_runtime_1.jsx)("p", { children: v.data.record.manual_reason }), v.data.review && (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("p", { children: v.data.review.scoring?.summary }), [...v.data.review.result.points, ...v.data.review.result.contradictions].map((p, i) => (0, jsx_runtime_1.jsxs)("p", { children: [p.statement, " \u00B7 ", p.citations.join(', ')] }, i)), (0, jsx_runtime_1.jsx)("p", { children: v.data.review.result.uncertainty })] })] }, v.id)), k.decision && k.decision.decision !== 'Pending Review' && c.status !== 'Closed' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("input", { className: "input", value: reason, onChange: e => write(e.target.value), placeholder: "Why does the decision need another review?" }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", disabled: reason.trim().length < 10, onClick: reopen, children: "Reopen for manual review" })] }), err && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: err })] })] }), c.subject_type === 'individual' && (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => open(true), children: "Compare photos or check ID" }), show && (0, jsx_runtime_1.jsx)(IdentityFiles, { initial: k.id, c: c, close: () => { open(false); refresh(k); }, changed: () => { open(false); refresh(k); } })] });
}
function ResolutionSettings() {
    const [cfg, save] = (0, react_1.useState)();
    const [approved, accept] = (0, react_1.useState)(false);
    const [err, error] = (0, react_1.useState)('');
    const toast = (0, ui_1.useToast)();
    (0, react_1.useEffect)(() => { api_1.api.get('/admin/resolution').then(save).catch(e => error(e.message)); }, []);
    const set = (k, v) => { save({ ...cfg, [k]: v }); accept(false); };
    const submit = async () => {
        try {
            save(await api_1.api.put('/admin/resolution', { ...cfg, authorised: approved }));
            accept(false);
            toast('Resolution rules saved', 'ok');
            error('');
        }
        catch (e) {
            error(e.message);
        }
    };
    const purge = async () => {
        try {
            const s = await api_1.api.post('/admin/identity-retention');
            if (!s.count) {
                toast('No expired copies to remove.', 'ok');
                return;
            }
            if (confirm('Permanently remove ' + s.count + ' expired ID and photo copies from closed cases? Evidence history and backups remain.')) {
                const r = await api_1.api.post('/admin/identity-retention', { confirm: true });
                toast(r.count + ' copies removed', 'ok');
            }
        }
        catch (e) {
            error(e.message);
        }
    };
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Screening and automatic exclusions", style: { gridColumn: '1 / -1' }, children: [err && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: err }), cfg && (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: cfg.prompt_search, onChange: e => set('prompt_search', e.target.checked) }), "Offer a customer search when a case is created. Show recipients and terms first."] }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: cfg.enabled, onChange: e => set('enabled', e.target.checked) }), "Automatically exclude eligible low-risk records after verification"] }), (0, jsx_runtime_1.jsx)("p", { className: "small", children: "Only verified original dates and permanent identifiers from the same scheme can qualify. Sensitive roles, sanctions, prior decisions, open drafts and missing or mixed evidence block automation. Supervisor rules still apply. Changing policy reopens automated decisions in open cases." }), (0, jsx_runtime_1.jsxs)("div", { className: "grid g2", children: [(0, jsx_runtime_1.jsxs)("label", { children: ["Approved permanent ID scheme", (0, jsx_runtime_1.jsx)("input", { className: "input", placeholder: "XX-CIVIL", value: cfg.scheme, onChange: e => set('scheme', e.target.value) })] }), (0, jsx_runtime_1.jsxs)("label", { children: ["Required differences", (0, jsx_runtime_1.jsxs)("select", { className: "input", value: cfg.min_conflicts, onChange: e => set('min_conflicts', Number(e.target.value)), children: [(0, jsx_runtime_1.jsx)("option", { value: "2", children: "Birth date and permanent national ID" }), (0, jsx_runtime_1.jsx)("option", { value: "3", children: "Also require a different parent name" })] })] }), (0, jsx_runtime_1.jsxs)("label", { children: ["Minimum birth year difference", (0, jsx_runtime_1.jsx)("input", { className: "input", type: "number", min: "1", max: "40", value: cfg.year_gap, onChange: e => set('year_gap', Number(e.target.value)) })] }), (0, jsx_runtime_1.jsxs)("label", { children: ["Potential match threshold", (0, jsx_runtime_1.jsxs)("select", { className: "input", value: cfg.match_grade, onChange: e => set('match_grade', Number(e.target.value)), children: [(0, jsx_runtime_1.jsx)("option", { value: "2", children: "Supporting evidence \u00B7 2" }), (0, jsx_runtime_1.jsx)("option", { value: "3", children: "Strong identifier \u00B7 3" })] })] }), (0, jsx_runtime_1.jsxs)("label", { children: ["Approved local Ollama model for ID text", (0, jsx_runtime_1.jsx)("input", { className: "input", value: cfg.local_model, placeholder: "Blank disables local AI", onChange: e => set('local_model', e.target.value) })] }), (0, jsx_runtime_1.jsxs)("label", { children: ["Days to keep ID files after closure \u00B7 0 keeps copies", (0, jsx_runtime_1.jsx)("input", { className: "input", type: "number", min: "0", max: "3650", value: cfg.retention_days, onChange: e => set('retention_days', Number(e.target.value)) })] })] }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: cfg.require_search, onChange: e => set('require_search', e.target.checked) }), "Require a completed public search before automatic exclusion"] }), cfg.enabled && (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: approved, onChange: e => accept(e.target.checked) }), "I have approval for this rule and the selected identifier scheme."] }), (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("button", { className: "btn primary", disabled: cfg.enabled && !approved, onClick: submit, children: "Save screening rules" }), (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: purge, children: "Review expired copies" })] })] })] });
}

},
"pages/MatchCenter":function(require,exports,module){
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MatchCenter;
exports.PageViewer = PageViewer;
exports.FindingCard = FindingCard;
exports.ConsentModal = ConsentModal;
const jsx_runtime_1 = require("react/jsx-runtime");
const IdentityReview_1 = require("pages/IdentityReview");
const react_1 = __importStar(require("react"));
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const GroupReview_1 = require("pages/GroupReview");
const App_1 = require("App");
const ui_1 = require("ui");
const disclosure_1 = require("disclosure");
const auth_1 = require("auth");
const DECISIONS = [
    ['Positive Match', 'Positive Match', 'identity confirmed by analyst'],
    ['Possible Match', 'Possible Match', 'further investigation required'],
    ['False Positive', 'False Positive', 'identity excluded by analyst'],
    ['Insufficient Information', 'Request more evidence', 'cannot be determined from available evidence'],
    ['Escalated', 'Escalated for Additional Review', 'refer to supervisor / MLRO'],
    ['Pending Review', 'Pending Review', 'no conclusion yet'],
];
const blank = () => ({ decision: '', rationale: '', references: [], follow_up: '' });
const queues = [['matches', 'Matches'], ['followup', 'Other checks'], ['excluded', 'Excluded']];
function MatchCenter({ id }) {
    const { route, reloadCases } = (0, App_1.useApp)();
    const toast = (0, ui_1.useToast)();
    const [c, setCase] = (0, react_1.useState)();
    const [error, setError] = (0, react_1.useState)('');
    const [sel, select] = (0, react_1.useState)();
    const [overview, table] = (0, react_1.useState)(false);
    const [subset, narrow] = (0, react_1.useState)('');
    const [group, queue] = (0, react_1.useState)('matches');
    const [q, search] = (0, react_1.useState)('');
    const [onlyOpen, filter] = (0, react_1.useState)(false);
    const [mode, show] = (0, react_1.useState)('');
    const [ev, setEv] = (0, react_1.useState)({});
    const [merge, mark] = (0, react_1.useState)([]);
    const [notes, setNotes] = (0, react_1.useState)([]);
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [savingError, saveIssue] = (0, react_1.useState)('');
    const serial = (0, react_1.useRef)(0);
    const loadCase = (0, react_1.useCallback)(async () => {
        if (!id)
            return;
        const n = ++serial.current;
        try {
            const x = await api_1.api.get('/cases/' + id);
            if (n === serial.current) {
                setCase(x);
                setError('');
                return x;
            }
        }
        catch (e) {
            if (n === serial.current)
                setError(e.message);
        }
    }, [id]);
    const pick = (k) => { saveIssue(''); table(false); narrow(''); queue((k.resolution?.queue || k.review.group)); select(k.id); show(''); search(''); filter(false); };
    (0, react_1.useEffect)(() => {
        narrow('');
        search('');
        filter(false);
        show('');
        loadCase().then(x => {
            if (!x)
                return;
            const k = x.candidates.find((v) => v.id === Number(route.query.get('c')));
            if (k)
                pick(k);
            else {
                table(x.candidates.length > 12);
                queue(queues.find(a => a[0] === route.query.get('queue'))?.[0] || 'matches');
                select(undefined);
            }
        });
    }, [route.query, loadCase]);
    const records = c?.candidates || [];
    const priorities = records.filter(k => k.triage.sensitive && !k.review.complete);
    const list = records.filter(k => (subset === 'sensitive' ? priorities.includes(k) : (k.resolution?.queue || k.review.group) === group && (!subset || k.triage.code === subset)) && (!onlyOpen || !k.review.complete)
        && [k.name, k.seq, k.document_name, ...(k.attributes.reference_id || []).map((v) => v.value), k.triage.full_name?.value].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
        .sort((a, b) => Number(b.resolution?.code === 'positive') - Number(a.resolution?.code === 'positive') || (b.resolution?.grade || 0) - (a.resolution?.grade || 0) || a.triage.rank - b.triage.rank || a.seq - b.seq);
    const cand = list.find(k => k.id === sel) || list.find(k => !k.review.complete) || list[0];
    const idx = list.indexOf(cand);
    const kid = cand?.id;
    const path = (key) => '/cases/' + id + '/candidates/' + key;
    const drafts = (0, react_1.useRef)(new Map());
    const pending = (0, react_1.useRef)(new Map());
    const timers = (0, react_1.useRef)(new Map());
    const [failed, fail] = (0, react_1.useState)({});
    const [, refresh] = (0, react_1.useState)(0);
    const initial = cand?.draft;
    const draft = drafts.current.get(kid) || { decision: initial?.decision || '', rationale: initial?.rationale || '', references: initial?.references || [], follow_up: initial?.follow_up || '', factors: initial?.factors || {}, savedAt: initial?.updated_at };
    // Each record has an independent debounce timer and ordered writes.
    const flush = (key) => {
        clearTimeout(timers.current.get(key));
        timers.current.delete(key);
        const snapshot = drafts.current.get(key);
        if (!snapshot?.dirty)
            return pending.current.get(key) || Promise.resolve();
        const baseId = records.find(k => k.id === key)?.decision?.id ?? null;
        const task = (pending.current.get(key) || Promise.resolve()).then(async () => {
            if (drafts.current.get(key) !== snapshot || !snapshot.dirty)
                return;
            try {
                const r = await api_1.api.put(path(key) + '/draft', { ...snapshot, expected_decision_id: baseId });
                if (drafts.current.get(key) === snapshot) {
                    drafts.current.set(key, { ...snapshot, dirty: false, savedAt: r.saved_at });
                    fail(f => ({ ...f, [key]: '' }));
                    refresh(i => i + 1);
                }
            }
            catch (e) {
                fail(f => ({ ...f, [key]: e.message }));
                toast('Draft unsaved. ' + e.message, 'bad');
            }
        });
        pending.current.set(key, task);
        return task;
    };
    const change = (patch) => {
        saveIssue('');
        drafts.current.set(kid, { ...(drafts.current.get(kid) || draft), ...patch, dirty: true });
        refresh(i => i + 1);
        clearTimeout(timers.current.get(kid));
        timers.current.set(kid, window.setTimeout(() => flush(kid), 550));
    };
    (0, react_1.useEffect)(() => () => {
        if (kid && timers.current.has(kid))
            void flush(kid);
    }, [kid, mode]);
    (0, react_1.useEffect)(() => {
        const warn = (e) => {
            if (Array.from(drafts.current.values()).some(d => d.dirty)) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, []);
    const changed = async (k) => {
        const x = await loadCase();
        const current = x?.candidates.find((v) => v.id === k.id);
        if (current)
            pick(current);
        reloadCases();
    };
    const save = async () => {
        if (busy || !draft.decision || (draft.decision !== 'Pending Review' && draft.rationale.trim().length < 20))
            return;
        if (draft.decision === 'Positive Match') {
            if (!draft.references.length) {
                saveIssue('Select an evidence reference for this identity confirmation.');
                return;
            }
            if (!confirm('Confirm that you have verified this identity against sufficient supporting evidence for ' + c.profile.full_name + '?'))
                return;
        }
        saveIssue('');
        setBusy(true);
        try {
            await flush(kid);
            const k = await api_1.api.post(path(kid) + '/decisions', { ...draft, expected_decision_id: cand.decision?.id ?? null, expected_revision: cand.review_revision, apply_to_linked: false });
            drafts.current.set(kid, blank());
            fail(f => ({ ...f, [kid]: '' }));
            show('');
            setNotes(k.decision_check || []);
            toast('Decision recorded · ' + k.review.label, 'ok');
            if (((k.resolution?.queue || k.review.group) !== group && subset !== 'sensitive') || (subset && subset !== 'sensitive' && k.triage.code !== subset) || (subset === 'sensitive' && k.review.complete)) {
                const next = list.slice(idx + 1).concat(list.slice(0, idx)).find(v => !v.review.complete);
                const x = await loadCase();
                if (x) {
                    select(next?.id);
                    if (!next)
                        view(group);
                    reloadCases();
                }
            }
            else
                await changed(k);
        }
        catch (e) {
            saveIssue(e.message);
            toast(e.message, 'bad');
        }
        finally {
            setBusy(false);
        }
    };
    const move = (n) => { if (list[idx + n])
        select(list[idx + n].id); };
    (0, react_1.useEffect)(() => {
        const key = (e) => {
            if (mode === 'decision' && (e.ctrlKey || e.metaKey) && e.key === 'Enter' && document.querySelectorAll('[role=dialog]').length === 1) {
                e.preventDefault();
                void save();
            }
            if (overview || mode || document.querySelector('[role=dialog]'))
                return;
            if (e.altKey && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
                e.preventDefault();
                move(e.key === 'ArrowDown' ? 1 : -1);
            }
        };
        window.addEventListener('keydown', key);
        return () => window.removeEventListener('keydown', key);
    });
    const focus = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => { if (focus.current)
        focus.current.scrollTop = 0; }, [kid]);
    const evidence = (doc, page, text, tab = 'page') => {
        setEv({ doc: doc ?? cand.document_id, page: page ?? cand.pages?.[0] ?? 1, text, tab });
        show('evidence');
    };
    const close = () => { if (!busy) {
        saveIssue('');
        show('');
    } };
    if (!id)
        return (0, jsx_runtime_1.jsx)(App_1.NeedCase, { page: "match" });
    if (error)
        return (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "bad", children: [error, " ", (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => loadCase(), children: "Try again" })] });
    if (!c)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row card-pad", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Opening records\u2026"] });
    const count = (g) => records.filter(k => (k.resolution?.queue || k.review.group) === g).length;
    const view = (g, code = '') => { table(records.length > 12); queue(g); narrow(code); select(undefined); search(''); filter(false); };
    const finishGroup = async (msg) => {
        show('');
        view('matches');
        toast(msg, 'ok');
        await loadCase();
        reloadCases();
    };
    const showTable = overview && records.length > 12;
    const toDetail = (k, source = false) => {
        table(false);
        select(k.id);
        show('');
        if (source) {
            setEv({ doc: k.document_id, page: k.attributes.name?.[0]?.page || k.pages?.[0] || 1, text: k.attributes.name?.[0]?.evidence, tab: k.document_id ? 'page' : 'record' });
            show('evidence');
        }
    };
    const openBatch = async (target) => {
        setBusy(true);
        try {
            await Promise.all([...drafts.current.keys()].map(flush));
            if ([...drafts.current.values()].some(d => d.dirty)) {
                toast('Save the current draft first.', 'bad');
                return;
            }
            if (await loadCase())
                show(target);
        }
        finally {
            setBusy(false);
        }
    };
    const buckets = new Map();
    for (const k of records.filter(k => (k.resolution?.queue || k.review.group) === group).sort((a, b) => a.triage.rank - b.triage.rank)) {
        const code = k.triage.code;
        if (!buckets.has(code))
            buckets.set(code, []);
        buckets.get(code).push(k);
    }
    const grouped = new Map();
    for (const k of list) {
        const ref = k.attributes.reference_id?.[0]?.value?.trim();
        const key = ref && k.document_id ? JSON.stringify([k.document_id, ref, k.name, k.review.label]) : String(k.id);
        grouped.set(key, [...(grouped.get(key) || []), k]);
    }
    const option = (k) => (0, jsx_runtime_1.jsxs)("button", { className: "result-item", "aria-pressed": kid === k.id, onClick: () => select(k.id), children: [(0, jsx_runtime_1.jsx)("strong", { children: k.name }), (0, jsx_runtime_1.jsxs)("span", { children: ["#", k.seq, " ", k.pages?.length ? ' · p. ' + k.pages.join(', ') : ''] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: k.review.label === 'Positive Match' ? 'bad' : k.review.complete ? 'ok' : group === 'matches' ? 'warn' : 'info', children: k.triage.code === 'full' && k.resolution?.queue === 'followup' ? 'Full name only' : k.resolution?.code === 'likely' ? 'Likely false positive' : k.review.label }), k.triage.sensitive && !k.review.complete && (0, jsx_runtime_1.jsx)("span", { className: "sensitive-label", children: "Priority" }), (drafts.current.get(k.id)?.rationale || (!drafts.current.has(k.id) && k.draft)) && ' Draft'] })] }, k.id);
    const a = cand?.assessment;
    return (0, jsx_runtime_1.jsxs)("div", { className: "review-shell", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => (0, App_1.go)('case/' + id), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ChevronLeft, { size: 15 }), "Case"] }), (0, jsx_runtime_1.jsx)("h2", { children: "Match review" }), (0, jsx_runtime_1.jsxs)("span", { className: "muted small", children: [records.length, " records checked for ", c.profile.full_name] }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), c.status !== 'Closed' && records.length > 0 && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [records.length > 1 && (0, jsx_runtime_1.jsxs)("button", { className: "btn ghost sm", onClick: () => { mark([]); show('merge'); }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Merge, { size: 14 }), "Merge"] }), c.profile.subject_type === 'individual' && c.triage.missing_dob > 0 && (0, jsx_runtime_1.jsx)("button", { className: "btn sm", disabled: busy, onClick: () => openBatch('dates'), children: "Check birth dates" }), records.some(k => k.triage.action) && (0, jsx_runtime_1.jsx)("button", { className: "btn primary sm", disabled: busy, onClick: () => openBatch('batch'), children: "Review a group" })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "queue-tabs", children: [queues.map(([g, label]) => (0, jsx_runtime_1.jsxs)("button", { "aria-pressed": g === group && subset !== 'sensitive', onClick: () => view(g), children: [label, " ", (0, jsx_runtime_1.jsx)("b", { children: count(g) })] }, g)), records.length > 12 && (0, jsx_runtime_1.jsx)("button", { onClick: () => table(!overview), children: overview ? 'Compare one' : 'View table' }), priorities.length > 0 && (0, jsx_runtime_1.jsxs)("button", { className: "priority-tab", "aria-pressed": subset === 'sensitive', onClick: () => view('followup', 'sensitive'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.AlertTriangle, { size: 14 }), " Priority ", (0, jsx_runtime_1.jsx)("b", { children: priorities.length })] })] }), records.length > 0 && (0, jsx_runtime_1.jsx)("div", { className: "review-stats small", children: subset === 'sensitive' ? (0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: "These open records contain sensitive terms or need a record boundary check. They are also counted in the other tabs. Verify the original wording." }) :
                    (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("b", { children: [c.triage.groups.positive || 0, " confirmed"] }), (0, jsx_runtime_1.jsxs)("span", { children: [c.resolution?.counts?.potential || 0, " potential"] }), (0, jsx_runtime_1.jsxs)("span", { children: [c.resolution?.counts?.auto || 0, " automatically excluded"] }), (0, jsx_runtime_1.jsxs)("span", { children: [c.triage.matching_identifier, " with a matching strong identifier"] }), !!c.triage.groups.full && (0, jsx_runtime_1.jsxs)("span", { children: [c.triage.groups.full, " full-name or alias leads only"] }), c.profile.subject_type === 'individual' && c.triage.missing_dob > 0 && (0, jsx_runtime_1.jsxs)("span", { children: [c.triage.missing_dob, " missing a listed birth date"] }), (0, jsx_runtime_1.jsxs)("span", { children: [records.filter(k => !k.review.complete).length, " open"] })] }) }), mode === 'batch' && (0, jsx_runtime_1.jsx)(GroupReview_1.GroupReview, { c: c, onDone: finishGroup, onPick: pick, onClose: close }), mode === 'dates' && (0, jsx_runtime_1.jsx)(GroupReview_1.BirthEvidence, { c: c, onDone: finishGroup, onClose: close }), Object.entries(failed).map(([key, msg]) => msg && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "bad", children: ["Unsaved draft for ", records.find(k => k.id === Number(key))?.name, ". ", msg, " ", (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => flush(Number(key)), children: "Retry save" })] }, key)), showTable ? (0, jsx_runtime_1.jsxs)("section", { className: "card triage-board", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row board-tools", children: [(0, jsx_runtime_1.jsx)("h3", { children: subset === 'sensitive' ? 'Priority checks' : group === 'matches' ? 'Potential and confirmed matches' : group === 'excluded' ? 'Excluded records' : 'Other checks' }), (0, jsx_runtime_1.jsxs)("span", { className: "muted small", children: [list.length, " shown"] }), group === 'matches' && count('matches') > 0 && (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", title: "Excel file with every positive and possible match, including any hidden by filters", disabled: busy, onClick: async () => {
                                    setBusy(true);
                                    try {
                                        await (0, api_1.download)('/cases/' + id + '/report?format=xlsx&scope=significant');
                                        toast('Matches exported. Outstanding checks remain open.', 'ok');
                                    }
                                    catch (e) {
                                        toast(e.message, 'bad');
                                    }
                                    finally {
                                        setBusy(false);
                                    }
                                }, children: ["Export matches (", count('matches'), ")"] }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), count(group) > 0 && subset !== 'sensitive' && (0, jsx_runtime_1.jsxs)("select", { className: "input", "aria-label": "Filter by reason", value: subset, onChange: e => { narrow(e.target.value); select(undefined); }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "All reasons" }), Array.from(buckets.entries()).map(([code, rows]) => (0, jsx_runtime_1.jsxs)("option", { value: code, children: [rows[0].triage.title, " (", rows.length, ")"] }, code))] }), (count(group) > 0 || subset === 'sensitive') && (0, jsx_runtime_1.jsx)("input", { type: "search", className: "input", "aria-label": "Find a listed record", value: q, placeholder: "Find name or reference", onChange: e => search(e.target.value) })] }), group === 'followup' && c.triage.groups.full > 0 && (0, jsx_runtime_1.jsx)("div", { className: "board-hint", children: "A full name or alias is a lead. Check a date of birth or official ID before confirming identity." }), group === 'matches' && !count('matches') && count('followup') > 0 ? (0, jsx_runtime_1.jsxs)("div", { className: "card-pad col", children: [(0, jsx_runtime_1.jsx)("h3", { children: "No potential or confirmed matches" }), (0, jsx_runtime_1.jsxs)("p", { children: [count('followup'), " records need more evidence. The case is still open."] }), !!priorities.length && (0, jsx_runtime_1.jsxs)("button", { className: "tool-link", onClick: () => view('followup', 'sensitive'), children: [(0, jsx_runtime_1.jsx)("strong", { children: "Check priority alerts first" }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), priorities.length, " records \u203A"] }), !!c.triage.groups.full && (0, jsx_runtime_1.jsxs)("button", { className: "tool-link", onClick: () => view('followup', 'full'), children: [(0, jsx_runtime_1.jsx)("strong", { children: "Compare full names and aliases" }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), c.triage.groups.full, " leads \u203A"] }), c.profile.subject_type === 'individual' && c.triage.missing_dob > 0 && (0, jsx_runtime_1.jsxs)("button", { className: "tool-link", disabled: busy, onClick: () => openBatch('dates'), children: [(0, jsx_runtime_1.jsx)("strong", { children: "Import verified birth dates together" }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), c.triage.missing_dob, " missing dates \u203A"] }), (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => view('followup'), children: "All outstanding checks" }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => (0, App_1.go)('case/' + id), children: "Add ID or check public sources" })] })] }) : list.length === 0 ? (0, jsx_runtime_1.jsxs)(ui_1.Empty, { title: group === 'matches' && !count('matches') ? 'No potential or confirmed matches' : 'No records in this view', children: [group === 'matches' && count('followup') > 0 && (0, jsx_runtime_1.jsxs)("p", { children: [count('followup'), " records still need evidence or review. They remain open."] }), q || subset ? (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => view(group), children: "Reset filters" }) : count('followup') > 0 && group !== 'followup' ? (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => view('followup'), children: "Review other checks" }) : (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => view('matches'), children: "View matches" })] }) :
                        (0, jsx_runtime_1.jsx)("div", { className: "board-scroll", children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Person or entity" }), (0, jsx_runtime_1.jsx)("th", { children: "Why review" }), (0, jsx_runtime_1.jsx)("th", { children: "Listed country" }), (0, jsx_runtime_1.jsx)("th", { children: "Listing and role" }), (0, jsx_runtime_1.jsx)("th", { children: "Source" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: Array.from(grouped.values()).map(rows => (0, jsx_runtime_1.jsx)(BoardRow, { rows: rows, onOpen: toDetail }, rows[0].id)) })] }) })] }) : (0, jsx_runtime_1.jsxs)("div", { className: "review-body", children: [(0, jsx_runtime_1.jsxs)("aside", { className: "card results", children: [(0, jsx_runtime_1.jsxs)("div", { className: "result-filter", children: [(0, jsx_runtime_1.jsx)("input", { className: "input", type: "search", "aria-label": "Filter records", placeholder: "Name or reference", value: q, onChange: e => search(e.target.value) }), buckets.size > 1 && subset !== 'sensitive' && (0, jsx_runtime_1.jsxs)("select", { className: "input bucket-select", "aria-label": "Filter by reason", value: subset, onChange: e => view(group, e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "All reasons" }), Array.from(buckets.entries()).map(([code, rows]) => (0, jsx_runtime_1.jsxs)("option", { value: code, children: [rows[0].triage.title, " (", rows.length, ")"] }, code))] }), group === 'matches' && (0, jsx_runtime_1.jsxs)("label", { className: "check small", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: onlyOpen, onChange: e => filter(e.target.checked) }), "Unresolved only"] })] }), (0, jsx_runtime_1.jsx)("div", { className: "result-list", children: Array.from(grouped.values()).map(rows => rows.length === 1 ? option(rows[0]) : (0, jsx_runtime_1.jsxs)("details", { open: rows.includes(cand), children: [(0, jsx_runtime_1.jsxs)("summary", { children: [rows[0].name, " \u00B7 ", rows.length, " records with same reference"] }), rows.map(option)] }, rows[0].id)) })] }), !cand ? (0, jsx_runtime_1.jsx)("div", { className: "card card-pad", children: (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: !records.length ? 'No screening records yet' : q || onlyOpen ? 'No records fit this filter' : 'No records in this view', children: !records.length ? (0, jsx_runtime_1.jsx)("button", { className: "btn primary", onClick: () => (0, App_1.go)('analysis/' + id), children: "Add screening report" }) : q || onlyOpen ? (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => { search(''); filter(false); }, children: "Clear filters" }) : count('followup') > 0 && group !== 'followup' ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("p", { children: "Unresolved records still require review. The case has not been cleared." }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: () => view('followup'), children: ["Review follow-up (", count('followup'), ")"] })] }) : (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => (0, App_1.go)('case/' + id), children: "Check case progress" }) }) }) :
                        (0, jsx_runtime_1.jsxs)("div", { className: "review-focus col", ref: focus, children: [(0, jsx_runtime_1.jsxs)("section", { className: "card review-lead", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("h2", { children: cand.name }), (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: cand.review.label === 'Positive Match' ? 'bad' : cand.review.complete ? 'ok' : 'warn', children: cand.resolution?.label || cand.review.label }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm icon", "aria-label": "Previous record", title: "Previous \u00B7 Alt + Up", disabled: idx < 1, onClick: () => move(-1), children: (0, jsx_runtime_1.jsx)(lucide_react_1.ChevronLeft, { size: 16 }) }), idx + 1, " of ", list.length, (0, jsx_runtime_1.jsx)("button", { className: "btn sm icon", "aria-label": "Next record", title: "Next \u00B7 Alt + Down", disabled: idx === list.length - 1, onClick: () => move(1), children: (0, jsx_runtime_1.jsx)(lucide_react_1.ChevronRight, { size: 16 }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "small muted", children: ["Customer \u00B7 ", c.profile.full_name, " \u00A0 / \u00A0 Record #", cand.seq, " \u00B7 ", cand.document_name || 'Manual entry'] }), (0, jsx_runtime_1.jsxs)("p", { children: [(0, jsx_runtime_1.jsx)("b", { children: "Why it appeared" }), " \u00A0 ", cand.triage.detail || a.preliminary.rationale] }), cand.triage.check_boundary && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: "Earlier extraction includes text from another entry. Verify the record boundary on the original page before deciding." }), (0, jsx_runtime_1.jsx)(Listing, { k: cand, evidence: evidence }), cand.decision && (0, jsx_runtime_1.jsxs)("p", { children: [(0, jsx_runtime_1.jsxs)("b", { children: [cand.decision.analyst, " \u00B7 ", cand.decision.label] }), " \u00A0", cand.decision.rationale, " ", cand.decision.reviews?.[cand.decision.reviews.length - 1]?.comment] }), (0, jsx_runtime_1.jsxs)("div", { className: "next-action", children: [(0, jsx_runtime_1.jsx)("b", { children: "Next step" }), " ", cand.review.next] }), (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => evidence(undefined, undefined, undefined, cand.document_id ? 'page' : 'record'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileText, { size: 15 }), cand.document_id ? 'View original' : 'View record'] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => evidence(undefined, undefined, undefined, 'sources'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Globe, { size: 15 }), "Research (", cand.finding_count, ")"] }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: () => { saveIssue(''); show('decision'); }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ShieldCheck, { size: 16 }), c.status === 'Closed' ? 'Decision history' : draft.savedAt || draft.dirty ? 'Resume draft' : cand.decision ? 'Review decision' : 'Record decision'] })] })] }), cand.decision?.review_status === 'Awaiting supervisor approval' && (0, jsx_runtime_1.jsx)(SupervisorReview, { caseId: id, cand: cand, onDone: changed }), cand.prior_clearance && (0, jsx_runtime_1.jsx)(PriorClearance, { caseId: id, cand: cand, onDone: changed }), cand.warnings?.map((w, i) => (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: w }, i)), cand.links?.length > 0 && (0, jsx_runtime_1.jsxs)("div", { className: "row", children: ["Related records ", cand.links.map((l) => (0, jsx_runtime_1.jsxs)("button", { className: "pg", onClick: () => pick(records.find(k => k.id === l.id)), children: ["#", l.seq, " \u00B7 ", l.reason] }, l.id))] }), (0, jsx_runtime_1.jsx)(Comparison, { caseId: id, cand: cand, onEvidence: evidence, onChanged: changed }), (0, jsx_runtime_1.jsx)(IdentityReview_1.ResolutionPanel, { c: c, k: cand, evidence: evidence, refresh: changed }, cand.id + ':' + cand.review_revision + ':' + (cand.decision?.id || 0)), (0, jsx_runtime_1.jsxs)("details", { className: "section", children: [(0, jsx_runtime_1.jsx)("summary", { children: "Provider checks and verification steps" }), (0, jsx_runtime_1.jsxs)("div", { className: "inner", children: [(0, jsx_runtime_1.jsxs)("p", { children: [cand.provider_classification, " ", cand.provider_score ? '· Similarity score ' + cand.provider_score + ' does not prove identity.' : ''] }), a.provider_check && (0, jsx_runtime_1.jsx)(ProviderCheck, { caseId: id, cand: cand, onEvidence: evidence, onChanged: changed }), (0, jsx_runtime_1.jsxs)("div", { className: "grid g2", children: [(0, jsx_runtime_1.jsx)(EvidenceList, { title: "Supporting evidence", tone: "ok", items: a.supporting }), (0, jsx_runtime_1.jsx)(EvidenceList, { title: "Contradictions", tone: "bad", items: a.contradictory }), (0, jsx_runtime_1.jsx)(EvidenceList, { title: "Check further", tone: "warn", items: a.ambiguous }), (0, jsx_runtime_1.jsx)(EvidenceList, { title: "Missing", tone: "", items: a.missing })] }), (0, jsx_runtime_1.jsx)("ol", { children: a.verification_steps.map((s, i) => (0, jsx_runtime_1.jsx)("li", { children: s }, i)) }), (0, jsx_runtime_1.jsx)("p", { children: a.disclaimer })] })] }), mode === 'evidence' && (0, jsx_runtime_1.jsx)(ui_1.Modal, { wide: true, title: 'Evidence · ' + cand.name, onClose: close, children: (0, jsx_runtime_1.jsx)("div", { className: "source-view", children: (0, jsx_runtime_1.jsx)(EvidencePanel, { caseId: id, cand: cand, c: c, ev: ev, setEv: setEv, onChanged: () => loadCase(), onSplit: ids => changed(ids[0]) }) }) }), mode === 'decision' && (0, jsx_runtime_1.jsxs)(ui_1.Modal, { wide: true, title: 'Decision · ' + cand.name, onClose: close, children: [savingError && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: savingError }), failed[kid] && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "bad", children: [failed[kid], " ", (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => flush(kid), children: "Retry draft" })] }), (0, jsx_runtime_1.jsx)("fieldset", { disabled: busy || c.status === 'Closed', className: "decision-form", children: (0, jsx_runtime_1.jsx)(DecisionPanel, { caseId: id, cand: cand, c: c, draft: draft, setDraft: change, onSave: save, onResearch: () => evidence(undefined, undefined, undefined, 'sources') }) }), busy && (0, jsx_runtime_1.jsx)("div", { role: "status", children: "Saving decision\u2026" })] })] }, kid)] }), mode === 'merge' && (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: "Merge parts of one record", onClose: close, footer: (0, jsx_runtime_1.jsx)("button", { className: "btn primary", disabled: busy || merge.length < 2, onClick: async () => {
                        if (!confirm('Merge the selected records? The originals will remain in history.'))
                            return;
                        setBusy(true);
                        try {
                            const r = await api_1.api.post('/cases/' + id + '/candidates/merge', { ids: merge });
                            await changed(r[0]);
                        }
                        catch (e) {
                            toast(e.message, 'bad');
                        }
                        finally {
                            setBusy(false);
                        }
                    }, children: "Merge selected" }), children: [(0, jsx_runtime_1.jsx)("p", { children: "Only combine parts that belong to the same entry in the source." }), records.map(k => (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: merge.includes(k.id), onChange: e => mark(e.target.checked ? [...merge, k.id] : merge.filter(i => i !== k.id)) }), "#", k.seq, " ", k.name, " \u00B7 ", k.document_name, " \u00B7 ", k.pages?.join(', ')] }, k.id))] }), notes.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Modal, { title: "Decision saved \u00B7 check these details", onClose: () => setNotes([]), children: notes.map(n => (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: n }, n)) })] });
}
function BoardRow({ rows, onOpen }) {
    const k = rows[0], t = k.triage;
    const role = k.attributes.occupation?.[0] || t.extra.find((v) => v.key === 'occupation');
    const listing = t.reason || k.attributes.reason_listed?.[0] || k.attributes.risk_category?.[0];
    const labels = k.assessment.attributes.filter((r) => r.key !== 'entity_type' && r.strength === 'strong' && ['exact', 'partial', 'variation', 'contradictory'].includes(r.status_key));
    const page = k.attributes.name?.[0]?.page || k.pages?.[0];
    return (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)("button", { className: "record-link", onClick: () => onOpen(k), children: k.name }), t.full_name?.value && t.full_name.value !== k.name && (0, jsx_runtime_1.jsxs)("div", { children: ["Alias \u00B7 ", t.full_name.value] }), (0, jsx_runtime_1.jsxs)("div", { className: "muted tiny", children: ["#", k.seq, " ", k.attributes.reference_id?.[0]?.value && '· Ref ' + k.attributes.reference_id[0].value] }), rows.length > 1 && (0, jsx_runtime_1.jsxs)("details", { children: [(0, jsx_runtime_1.jsxs)("summary", { children: [rows.length, " records"] }), rows.slice(1).map((v) => (0, jsx_runtime_1.jsxs)("button", { className: "pg", onClick: () => onOpen(v), children: ["#", v.seq] }, v.id))] })] }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: t.code === 'positive' ? 'bad' : t.code === 'excluded' ? 'ok' : (k.resolution?.queue || k.review.group) === 'matches' ? 'warn' : 'info', children: k.resolution?.label || t.title }), k.resolution && (0, jsx_runtime_1.jsxs)("div", { className: "tiny", children: ["Agreement ", k.resolution.grade, "/4 \u00B7 ", t.title] }), k.resolution?.timeline[0] && (0, jsx_runtime_1.jsxs)("div", { className: "tiny", children: [k.resolution.timeline[0].date, " \u00B7 Age ", k.resolution.timeline[0].age] }), t.sensitive && !k.review.complete && (0, jsx_runtime_1.jsx)("div", { className: "tiny", children: (0, jsx_runtime_1.jsx)("b", { children: t.check_boundary ? 'Check original page' : 'Priority check' }) }), labels.map((r) => (0, jsx_runtime_1.jsxs)("div", { className: "tiny", children: [r.label, " \u00B7 ", r.status] }, r.key)), k.draft && (0, jsx_runtime_1.jsx)("span", { className: "tiny", children: "Saved draft" })] }), (0, jsx_runtime_1.jsx)("td", { children: (k.attributes.residence || []).map((x) => x.value).join(', ') || '—' }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)("div", { children: listing?.value || '—' }), role && (0, jsx_runtime_1.jsx)("div", { className: "role-text muted", children: role.value })] }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("button", { className: "pg", onClick: () => onOpen(k, true), title: k.document_name || 'Open record', children: page ? 'p. ' + page : 'View' }) })] });
}
function Listing({ k, evidence }) {
    const first = (key) => k.attributes[key]?.[0] || k.triage.extra.find((v) => v.key === key);
    const data = [
        ['Full name or alias', k.triage.code === 'full' && k.triage.full_name],
        ['Listing reason', k.triage.reason || first('reason_listed') || first('risk_category')],
        ['Listed country', first('residence')],
        ['Priority term', k.triage.risk_line && { value: k.triage.risk_line.text.match(/sanction\w*|terror\w*|watch.?list|proliferation|wanted|sdn|ofac|interpol/i)?.[0], page: k.triage.risk_line.page, evidence: k.triage.risk_line.text }],
        ['Listed role', first('occupation')]
    ].filter(([, v]) => v);
    return data.length ? (0, jsx_runtime_1.jsx)("div", { className: "listing", children: data.map(([label, v]) => (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: label }), v.page ? (0, jsx_runtime_1.jsxs)("button", { className: "pg", onClick: () => evidence(v.document, v.page, v.evidence), children: [v.value, " \u00B7 p.", v.page] }) : v.value] }, label)) }) : null;
}
function PriorClearance({ caseId, cand, onDone }) {
    const toast = (0, ui_1.useToast)();
    const { auth } = (0, auth_1.useAuth)();
    const [revoke, setRevoke] = (0, react_1.useState)(false);
    const [reason, setReason] = (0, react_1.useState)('');
    const pc = cand.prior_clearance;
    const decided = cand.decision && cand.decision.decision !== 'Pending Review';
    const unchanged = pc.status === 'unchanged';
    return (0, jsx_runtime_1.jsxs)("div", { className: "prior-clear", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", style: { gap: 6 }, children: [(0, jsx_runtime_1.jsx)("b", { className: "small", children: "Cleared before for this customer" }), (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: unchanged ? 'info' : 'warn', children: unchanged ? 'Listed record unchanged' : 'Review required' }), pc.review_status === 'Awaiting supervisor approval' && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "warn", children: "Earlier clearance still awaiting approval" }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => (0, App_1.go)(`match/${pc.case_id}`), children: ["Open ", pc.case_ref] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "small", style: { marginTop: 4 }, children: ["Excluded on ", (0, api_1.fmtDate)(pc.cleared_at), " by ", (0, jsx_runtime_1.jsx)("b", { children: pc.cleared_by }), " in case ", pc.case_ref, "."] }), pc.rationale && (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", style: { whiteSpace: 'pre-wrap', marginTop: 2 }, children: ["Reasons then: ", pc.rationale] }), !unchanged && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "warn", title: "Review again:", children: ["the earlier clearance needs review (", pc.changed.join(', '), "). The earlier clearance cannot be re-used."] }), unchanged && !decided && (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginTop: 6 }, children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn sm primary", onClick: async () => {
                            try {
                                onDone(await api_1.api.post(`/cases/${caseId}/candidates/${cand.id}/reuse-clearance`, { clearance_id: pc.id }));
                                toast('Recorded as False Positive, re-using the earlier clearance', 'ok');
                            }
                            catch (e) {
                                toast(e.message, 'bad');
                            }
                        }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ShieldCheck, { size: 14 }), "The earlier reasons still apply \u2014 record False Positive"] }), (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "Saved as your decision, with a reference to the earlier one. The review policy still applies." })] }), (0, auth_1.roleAtLeast)(auth.user, 'Reviewer') && (0, jsx_runtime_1.jsx)("div", { style: { marginTop: 6 }, children: !revoke ? (0, jsx_runtime_1.jsx)("button", { className: "btn sm ghost", onClick: () => setRevoke(true), children: "Stop offering this clearance\u2026" }) :
                    (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)("input", { className: "input", placeholder: "Reason (at least 10 characters)", value: reason, onChange: e => setReason(e.target.value) }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm danger", disabled: reason.trim().length < 10, onClick: async () => {
                                    try {
                                        await api_1.api.post(`/clearances/${pc.id}/revoke`, { reason });
                                        onDone(await api_1.api.get(`/cases/${caseId}/candidates/${cand.id}`));
                                        toast('Clearance will no longer be offered', 'ok');
                                    }
                                    catch (e) {
                                        toast(e.message, 'bad');
                                    }
                                }, children: "Stop offering" }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => setRevoke(false), children: "Cancel" })] }) })] });
}
function EvidenceList({ title, items, tone }) {
    return (0, jsx_runtime_1.jsxs)("div", { className: "card", style: { padding: '10px 12px' }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginBottom: 4 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: tone, children: items.length }), (0, jsx_runtime_1.jsx)("b", { className: "small", children: title })] }), items.length ? (0, jsx_runtime_1.jsx)("ul", { className: "list-plain small", children: items.map((x, i) => (0, jsx_runtime_1.jsx)("li", { children: x }, i)) }) : (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "None" })] });
}
function Comparison({ caseId, cand, onEvidence, onChanged }) {
    const [edit, setEdit] = (0, react_1.useState)(null);
    const [reason, setReason] = (0, react_1.useState)('');
    const toast = (0, ui_1.useToast)();
    const [correct, corrections] = (0, react_1.useState)(false);
    const [all, expand] = (0, react_1.useState)(false);
    const keyOf = (k) => k === 'name' ? 'name' : k;
    const attrs = { ...cand.attributes };
    for (const x of cand.triage.extra)
        attrs[x.key] = [...(attrs[x.key] || []), { ...x, recovered: true }];
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("h3", { children: "Identity comparison" }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => corrections(!correct), children: correct ? 'Finish corrections' : 'Correct values' }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => expand(!all), children: all ? 'Show key fields' : 'All fields' })] }), (0, jsx_runtime_1.jsx)("div", { className: "card compare-wrap", children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl cmp", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { style: { width: '18%' }, children: "Attribute" }), (0, jsx_runtime_1.jsx)("th", { style: { width: '22%' }, children: "Customer" }), (0, jsx_runtime_1.jsx)("th", { style: { width: '27%' }, children: "Screening candidate" }), (0, jsx_runtime_1.jsx)("th", { children: "Status" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: cand.assessment.attributes.map((r) => {
                                const vals = (attrs[keyOf(r.key)] || []).concat(r.key === 'name' ? (attrs.aliases || []).map((a) => ({ ...a, alias: true })) : []);
                                if (!all && !correct && !vals.length && !r.customer_value && !['name', 'strong'].includes(r.strength))
                                    return null;
                                return (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)("b", { className: "small", children: r.label }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: r.key === 'entity_type' ? 'Record type' : r.strength === 'strong' ? 'Strong identifier' : r.strength === 'name' ? 'Name' : 'Supporting indicator' })] }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: r.customer_value || (0, jsx_runtime_1.jsx)("span", { className: "faint", children: "Not supplied" }) }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: (0, jsx_runtime_1.jsxs)("div", { className: "val", children: [vals.length === 0 && (0, jsx_runtime_1.jsx)("span", { className: "faint", children: "Not reported" }), vals.map((v, i) => (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", style: { gap: 5 }, children: [(0, jsx_runtime_1.jsxs)("span", { style: { overflowWrap: 'break-word', minWidth: 0 }, children: [v.alias && (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "aka " }), v.value] }), v.source?.startsWith('analyst') && (0, jsx_runtime_1.jsx)("span", { className: "edited", title: v.original_value ? `Original: ${v.original_value}` : 'Entered by analyst', children: v.original_value ? 'corrected' : 'analyst' }), v.page && (0, jsx_runtime_1.jsxs)("button", { className: "pg", onClick: () => onEvidence(v.document, v.page, v.evidence), title: v.evidence, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Link2, { size: 10 }), "p.", v.page] }), v.source === 'analyst-verified' && (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: ["Source \u00B7 ", v.evidence] }), correct && !v.alias && !v.recovered && (0, jsx_runtime_1.jsx)("button", { className: "btn ghost icon", style: { minHeight: 22, padding: 2 }, onClick: () => { setEdit({ key: keyOf(r.key), index: i, value: v.value, label: r.label }); setReason(''); }, "aria-label": `Correct ${r.label}`, children: (0, jsx_runtime_1.jsx)(lucide_react_1.Pencil, { size: 11 }) })] }, i)), correct && (0, jsx_runtime_1.jsxs)("button", { className: "btn ghost sm", style: { alignSelf: 'flex-start', minHeight: 22, padding: '0 4px', fontSize: 11.5 }, onClick: () => { setEdit({ key: keyOf(r.key), index: null, value: '', label: r.label }); setReason(''); }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Plus, { size: 11 }), "add value"] })] }) }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: api_1.STATUS_TONE[r.status], children: r.status }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", style: { marginTop: 3 }, children: all ? r.explanation : r.explanation.split(' Best pair:')[0] })] })] }, r.key);
                            }) })] }) }), cand.assessment.context.length > 0 && (0, jsx_runtime_1.jsxs)("div", { className: "card", style: { marginTop: 10, padding: '10px 12px' }, children: [(0, jsx_runtime_1.jsx)("h4", { style: { marginBottom: 6 }, children: "Context (never used to establish identity)" }), cand.assessment.context.map((x) => (0, jsx_runtime_1.jsxs)("div", { className: "small", style: { marginBottom: 4 }, children: [(0, jsx_runtime_1.jsxs)("b", { children: [x.label, ":"] }), " ", x.values.join('; '), x.evidence?.[0]?.page && (0, jsx_runtime_1.jsxs)("button", { className: "pg", style: { marginLeft: 6 }, onClick: () => onEvidence(undefined, x.evidence[0].page, x.evidence[0].evidence), children: ["p.", x.evidence[0].page] }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: x.explanation })] }, x.key))] }), edit && (0, jsx_runtime_1.jsx)(ui_1.Modal, { title: `${edit.index === null ? 'Add' : 'Correct'} candidate value — ${edit.label}`, onClose: () => setEdit(null), footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [edit.index !== null && (0, jsx_runtime_1.jsx)("button", { className: "btn danger", onClick: async () => { try {
                                onChanged(await api_1.api.patch(`/cases/${caseId}/candidates/${cand.id}/attributes`, { key: edit.key, index: edit.index, value: '', reason }));
                                setEdit(null);
                                toast('Value removed (original kept in history)', 'ok');
                            }
                            catch (e) {
                                toast(e.message, 'bad');
                            } }, children: "Remove value" }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => setEdit(null), children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", disabled: !edit.value.trim() || !reason.trim(), onClick: async () => { try {
                                onChanged(await api_1.api.patch(`/cases/${caseId}/candidates/${cand.id}/attributes`, { key: edit.key, index: edit.index, value: edit.value, reason }));
                                setEdit(null);
                                toast('Saved — assessment recalculated', 'ok');
                            }
                            catch (e) {
                                toast(e.message, 'bad');
                            } }, children: "Save" })] }), children: (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", children: "The original extracted value and its page reference are preserved; your correction is labelled and recorded in the audit trail." }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Value", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: edit.value, onChange: e => setEdit({ ...edit, value: e.target.value }), autoFocus: true }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Reason / source of correction", required: true, hint: "e.g. 'OCR misread 8 as 3 \u2014 see page 2 image'", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: reason, onChange: e => setReason(e.target.value) }) })] }) })] });
}
function DecisionPanel({ caseId, c, cand, draft, setDraft, onSave, onResearch }) {
    const toast = (0, ui_1.useToast)();
    const [source, describe] = (0, react_1.useState)('');
    const [ai, setAi] = (0, react_1.useState)(null);
    const [aiBusy, setAiBusy] = (0, react_1.useState)(false);
    const disclose = (0, disclosure_1.useDisclose)();
    if (!draft)
        return null;
    const refs = Array.from(new Set([
        ...(cand.pages || []).map((p) => `${cand.document_name || 'Report'} p.${p}`),
        ...cand.assessment.attributes.filter((r) => r.status_key !== 'missing').map((r) => `${r.label}: ${r.status}`),
        ...c.findings.filter((f) => f.candidate_id === cand.id).slice(0, 8).map((f) => `Source: ${f.title} (${f.verification})`),
        ...draft.references,
    ]));
    const needsRationale = draft.decision && draft.decision !== 'Pending Review';
    const tooShort = needsRationale && draft.rationale.trim().length < 20;
    return (0, jsx_runtime_1.jsxs)("div", { style: { padding: 14 }, className: "col", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("h3", { children: "Analyst decision" }), (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: draft.dirty ? 'Saving draft…' : draft.savedAt ? `Draft saved ${(0, api_1.fmtDate)(draft.savedAt)}` : '' }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: async () => { try {
                            const r = await api_1.api.get(`/cases/${caseId}/candidates/${cand.id}/draft-comment`);
                            setDraft({ rationale: (draft.rationale ? draft.rationale + '\n\n' : '') + r.text });
                            toast(r.label);
                        }
                        catch (e) {
                            toast(e.message, 'bad');
                        } }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileText, { size: 14 }), "Insert evidence-based draft"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", disabled: aiBusy, title: "OpenAI is disabled by default \u2014 enable in Settings", onClick: async () => { const did = await disclose('ai_review', caseId, { candidate_id: cand.id }); if (!did)
                            return; setAiBusy(true); try {
                            setAi(await api_1.api.post(`/cases/${caseId}/candidates/${cand.id}/ai-review`, { disclosure_id: did }));
                        }
                        catch (e) {
                            toast(e.message, 'bad');
                        }
                        finally {
                            setAiBusy(false);
                        } }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Bot, { size: 14 }), "AI evidence review"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "grid", style: { gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', alignItems: 'start' }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 6 }, children: [tooShort && (0, jsx_runtime_1.jsx)("span", { className: "tiny", style: { color: 'var(--bad)' }, children: "Rationale of at least 20 characters required." }), (0, jsx_runtime_1.jsx)("div", { className: "col", style: { gap: 6 }, role: "radiogroup", "aria-label": "Decision", children: [DECISIONS.slice(0, 2), DECISIONS.slice(2)].map((items, i) => {
                                    const choices = items.map(([k, l, d]) => (0, jsx_runtime_1.jsxs)("label", { className: (0, ui_1.cx)('decision-opt', draft.decision === k && 'sel'), children: [(0, jsx_runtime_1.jsx)("input", { type: "radio", name: `dec-${cand.id}`, checked: draft.decision === k, onChange: () => setDraft({ decision: k }) }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("div", { className: "small", children: (0, jsx_runtime_1.jsx)("b", { children: l }) }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: d })] })] }, k));
                                    return i ? (0, jsx_runtime_1.jsxs)("details", { className: "section", open: items.some(x => x[0] === draft.decision), children: [(0, jsx_runtime_1.jsx)("summary", { children: "Exclude, escalate or defer" }), (0, jsx_runtime_1.jsx)("div", { className: "inner col", children: choices })] }, i) : (0, jsx_runtime_1.jsx)(react_1.default.Fragment, { children: choices }, i);
                                }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Supporting rationale", required: !!needsRationale, hint: tooShort ? 'At least 20 characters are required for a substantive decision.' : 'Reference identifiers, pages and sources. Based only on available evidence.', children: (0, jsx_runtime_1.jsx)("textarea", { className: "input", style: { minHeight: 110 }, value: draft.rationale, onChange: e => setDraft({ rationale: e.target.value }), placeholder: "e.g. Full DOB and passport number on p.1 agree with KYC documents; nationality overlaps\u2026" }) }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { gap: 10 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Photograph (if the source has one)", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: draft.factors?.photo || '', onChange: e => setDraft({ factors: { ...(draft.factors || {}), photo: e.target.value } }), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Not checked" }), (0, jsx_runtime_1.jsx)("option", { children: "Match" }), (0, jsx_runtime_1.jsx)("option", { children: "Mismatch" }), (0, jsx_runtime_1.jsx)("option", { children: "Not available" })] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Context (occupation, location, story)", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: draft.factors?.context || '', onChange: e => setDraft({ factors: { ...(draft.factors || {}), context: e.target.value } }), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Not checked" }), (0, jsx_runtime_1.jsx)("option", { children: "Supports a match" }), (0, jsx_runtime_1.jsx)("option", { children: "Against a match" }), (0, jsx_runtime_1.jsx)("option", { children: "Unclear" })] }) })] }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Follow-up actions", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: draft.follow_up, onChange: e => setDraft({ follow_up: e.target.value }), placeholder: "e.g. Request certified passport copy" }) }), (0, jsx_runtime_1.jsxs)("details", { className: "section", open: draft.decision === 'Positive Match', children: [(0, jsx_runtime_1.jsxs)("summary", { className: "small", children: ["Evidence references (", draft.references.length, " selected)"] }), (0, jsx_runtime_1.jsx)("div", { className: "inner chip-select", children: refs.map(r => (0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, ui_1.cx)('chip', draft.references.includes(r) && 'on'), onClick: () => setDraft({ references: draft.references.includes(r) ? draft.references.filter(x => x !== r) : [...draft.references, r] }), children: r }, r)) }), (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("input", { "aria-label": "Additional evidence reference", className: "input", value: source, placeholder: "Document reference and page", onChange: e => describe(e.target.value) }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: "btn sm", disabled: !source.trim(), onClick: () => { setDraft({ references: Array.from(new Set([...draft.references, source.trim()])) }); describe(''); }, children: "Add reference" })] })] }), ['Positive Match', 'Possible Match'].includes(cand.decision?.decision) && (0, jsx_runtime_1.jsx)("div", { children: (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: onResearch, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Globe, { size: 14 }), "Run supplementary public-source research"] }) })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "row save-bar", children: [(0, jsx_runtime_1.jsx)("span", { className: "small muted", children: draft.decision === 'Positive Match' && !draft.references.length ? 'Choose or add evidence below the rationale.' : draft.dirty ? 'Saving draft…' : draft.savedAt ? 'Draft saved' : '' }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", disabled: !draft.decision || !!tooShort || (draft.decision === 'Positive Match' && !draft.references.length), onClick: onSave, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ShieldCheck, { size: 16 }), "Save decision"] })] }), cand.decision_history.length > 0 && (0, jsx_runtime_1.jsxs)("details", { className: "section", children: [(0, jsx_runtime_1.jsxs)("summary", { children: ["Decision history (", cand.decision_history.length, ") \u2014 previous decisions are never overwritten"] }), (0, jsx_runtime_1.jsx)("div", { className: "inner timeline", children: [...cand.decision_history].reverse().map((h) => (0, jsx_runtime_1.jsxs)("div", { className: "t", children: [(0, jsx_runtime_1.jsxs)("div", { className: "small", children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: api_1.DECISION_TONE[h.decision], children: h.label }), " ", (0, jsx_runtime_1.jsx)("b", { children: h.analyst }), " \u00B7 ", (0, api_1.fmtDate)(h.created_at), h.supersedes_id && (0, jsx_runtime_1.jsxs)("span", { className: "tiny muted", children: [" \u00B7 amends #", h.supersedes_id] }), h.review_status !== 'Not required' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u00B7 ", (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: h.review_status === 'Approved' ? 'ok' : h.review_status === 'Returned to analyst' ? 'bad' : 'info', children: h.review_status })] })] }), (h.reviews || []).map((r) => (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: ["Supervisor ", r.supervisor, ": ", r.outcome, " \u00B7 ", (0, api_1.fmtDate)(r.created_at), r.comment ? ` — ${r.comment}` : ''] }, r.id)), (0, jsx_runtime_1.jsx)("div", { className: "small", style: { whiteSpace: 'pre-wrap' }, children: h.rationale }), h.references?.length > 0 && (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: ["Refs: ", h.references.join(' · ')] })] }, h.id)) })] }), ai && (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: "AI-generated interpretation", wide: true, onClose: () => setAi(null), children: [(0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "warn", children: [ai.label, " Model ", ai.model, " \u00B7 est. cost $", ai.cost_usd] }), ai.scoring && (0, jsx_runtime_1.jsxs)("p", { children: [(0, jsx_runtime_1.jsxs)("b", { children: ["Agreement ", ai.scoring.agreement, "/4"] }), " \u00B7 ", ai.scoring.summary, " The grade uses the recorded identifiers. AI interpretation cannot clear or confirm a record."] }), (0, jsx_runtime_1.jsx)("ul", { children: ai.result.points.map((p, i) => (0, jsx_runtime_1.jsxs)("li", { children: [p.statement, " ", (0, jsx_runtime_1.jsx)(ui_1.Badge, { children: p.kind }), " ", (0, jsx_runtime_1.jsx)("span", { className: "mono tiny", children: p.citations.join(', ') })] }, i)) }), ai.result.contradictions.length > 0 && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("h4", { children: "Contradictions" }), (0, jsx_runtime_1.jsx)("ul", { children: ai.result.contradictions.map((p, i) => (0, jsx_runtime_1.jsxs)("li", { children: [p.statement, " ", (0, jsx_runtime_1.jsx)("span", { className: "mono tiny", children: p.citations.join(', ') })] }, i)) })] }), (0, jsx_runtime_1.jsxs)("details", { className: "section", children: [(0, jsx_runtime_1.jsx)("summary", { children: "Cited evidence key" }), (0, jsx_runtime_1.jsx)("div", { className: "inner small", children: Object.entries(ai.evidence_ids || {}).map(([key, v]) => (0, jsx_runtime_1.jsxs)("p", { children: [(0, jsx_runtime_1.jsx)("b", { children: key }), " \u00B7 ", v[0], " \u00B7 ", v[1], v[2] ? ' · p.' + v[2] : ''] }, key)) })] }), (0, jsx_runtime_1.jsxs)("p", { className: "small", children: [(0, jsx_runtime_1.jsx)("b", { children: "Uncertainty:" }), " ", ai.result.uncertainty] })] })] });
}
function EvidencePanel({ caseId, c, cand, ev, setEv, onChanged, onSplit }) {
    const docs = c.documents;
    const doc = docs.find((d) => d.id === ev.doc) || docs.find((d) => d.id === cand.document_id);
    const findings = c.findings.filter((f) => f.candidate_id === cand.id);
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.Tabs, { value: ev.tab, onChange: k => setEv((e) => ({ ...e, tab: k })), tabs: [
                    { key: 'page', label: 'Original page' }, { key: 'text', label: 'Extracted text' },
                    { key: 'sources', label: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["Public sources ", (0, jsx_runtime_1.jsx)(ui_1.Badge, { children: findings.length })] }) }, { key: 'record', label: 'Record & edits' }
                ] }), (0, jsx_runtime_1.jsxs)("div", { className: "pane-body", children: [ev.tab === 'page' && (doc ? (0, jsx_runtime_1.jsx)(PageViewer, { caseId: caseId, doc: doc, page: ev.page || 1, text: ev.text, setPage: (p) => setEv((e) => ({ ...e, page: p, text: undefined })), candPages: cand.pages }) : (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: "Manual candidate \u2014 no source document" })), ev.tab === 'text' && (doc ? (0, jsx_runtime_1.jsx)(TextViewer, { caseId: caseId, doc: doc, page: ev.page || 1, text: ev.text, cand: cand, onSplit: onSplit, setPage: (p) => setEv((e) => ({ ...e, page: p })) }) : (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: "No extracted text" })), ev.tab === 'sources' && (0, jsx_runtime_1.jsx)(SourcesTab, { caseId: caseId, c: c, cand: cand, findings: findings, onChanged: onChanged }), ev.tab === 'record' && (0, jsx_runtime_1.jsxs)("div", { style: { padding: 12 }, className: "col", children: [(0, jsx_runtime_1.jsx)("h4", { children: "Raw record lines (as extracted)" }), (0, jsx_runtime_1.jsxs)("div", { className: "lines card", children: [(cand.lines || []).map((l, i) => (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("span", { className: "ln", children: ["p", l.page, ":", l.line] }), (0, jsx_runtime_1.jsx)("span", { children: l.text })] }, i)), !(cand.lines || []).length && (0, jsx_runtime_1.jsx)("div", { className: "muted small", style: { padding: 8 }, children: "Manual entry \u2014 no raw lines." })] }), (0, jsx_runtime_1.jsx)("h4", { children: "Analyst edits" }), (cand.history || []).length === 0 ? (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "No edits." }) : (cand.history || []).map((h, i) => (0, jsx_runtime_1.jsxs)("div", { className: "small", children: [(0, api_1.fmtDate)(h.ts), " \u00B7 ", (0, jsx_runtime_1.jsx)("b", { children: h.by }), " ", h.op, " ", (0, jsx_runtime_1.jsx)("span", { className: "mono", children: h.key }), h.reason && ` — ${h.reason}`] }, i)), cand.parent_ids?.length > 0 && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "info", children: ["Derived from candidate record(s) ", cand.parent_ids.join(', '), " (", cand.origin, "). Originals are preserved as superseded records."] })] })] })] });
}
function PageViewer({ caseId, doc, page, text, setPage, candPages }) {
    const [boxes, setBoxes] = (0, react_1.useState)([]);
    const [zoom, setZoom] = (0, react_1.useState)(() => Number(localStorage.getItem('pdf-zoom')) || 0.62);
    const [loaded, setLoaded] = (0, react_1.useState)(false);
    const [imageError, failedImage] = (0, react_1.useState)(false);
    const [nat, setNat] = (0, react_1.useState)(952);
    (0, react_1.useEffect)(() => { localStorage.setItem('pdf-zoom', String(zoom)); }, [zoom]);
    (0, react_1.useEffect)(() => {
        let live = true;
        setBoxes([]);
        if (text)
            api_1.api.get(`/cases/${caseId}/documents/${doc.id}/pages/${page}/highlight?text=${encodeURIComponent(text)}`).then(x => { if (live)
                setBoxes(x); }).catch(() => { });
        return () => { live = false; };
    }, [doc.id, page, text]);
    (0, react_1.useEffect)(() => { setLoaded(false); failedImage(false); }, [doc.id, page]);
    const ref = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => { if (boxes.length && loaded)
        ref.current?.querySelector('.hl')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [boxes, loaded]);
    return (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", style: { padding: '8px 10px', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, background: 'var(--surface)', zIndex: 2 }, children: [(0, jsx_runtime_1.jsx)("button", { className: "btn icon sm", disabled: page <= 1, onClick: () => setPage(page - 1), "aria-label": "Previous page", children: (0, jsx_runtime_1.jsx)(lucide_react_1.ChevronLeft, { size: 15 }) }), (0, jsx_runtime_1.jsxs)("span", { className: "small", children: ["Page ", (0, jsx_runtime_1.jsx)("b", { children: page }), " / ", doc.page_count] }), (0, jsx_runtime_1.jsx)("button", { className: "btn icon sm", disabled: page >= doc.page_count, onClick: () => setPage(page + 1), "aria-label": "Next page", children: (0, jsx_runtime_1.jsx)(lucide_react_1.ChevronRight, { size: 15 }) }), candPages?.length > 0 && (0, jsx_runtime_1.jsxs)("span", { className: "tiny muted", children: ["candidate: p.", candPages.join(', ')] }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsx)("button", { className: "btn icon sm", onClick: () => setZoom(z => Math.max(0.3, z - 0.1)), "aria-label": "Zoom out", children: (0, jsx_runtime_1.jsx)(lucide_react_1.ZoomOut, { size: 15 }) }), (0, jsx_runtime_1.jsx)("button", { className: "btn icon sm", onClick: () => setZoom(z => Math.min(1.6, z + 0.1)), "aria-label": "Zoom in", children: (0, jsx_runtime_1.jsx)(lucide_react_1.ZoomIn, { size: 15 }) }), (0, jsx_runtime_1.jsx)("a", { className: "btn sm", href: (0, api_1.fileUrl)(`/cases/${caseId}/documents/${doc.id}/file`) + `#page=${page}`, target: "_blank", rel: "noreferrer", title: "Open the original PDF", children: (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 14 }) })] }), text && (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", style: { padding: '6px 10px' }, children: [boxes.length ? "Highlighted" : "Source text", " \u00B7 \u201C", text, "\u201D ", loaded && !boxes.length && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "warn", children: "exact text not located on the image \u2014 see Extracted text" })] }), imageError && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: "Page preview unavailable. Open the original PDF above or switch to Extracted text." }), (0, jsx_runtime_1.jsx)("div", { ref: ref, style: { overflow: 'auto', textAlign: 'center', background: 'var(--surface-3)', minHeight: 300 }, children: (0, jsx_runtime_1.jsxs)("div", { className: "page-view", style: { transformOrigin: 'top left' }, children: [(0, jsx_runtime_1.jsx)("img", { onError: () => failedImage(true), src: (0, api_1.fileUrl)(`/cases/${caseId}/documents/${doc.id}/pages/${page}.png`), alt: `Page ${page} of ${doc.filename}`, style: { width: nat * zoom }, onLoad: e => { setNat(e.target.naturalWidth || 952); setLoaded(true); } }), boxes.map((b, i) => (0, jsx_runtime_1.jsx)("div", { className: "hl", style: { left: b.x * zoom, top: b.y * zoom, width: b.w * zoom, height: b.h * zoom } }, i))] }) })] });
}
function TextViewer({ caseId, doc, page, text, cand, onSplit, setPage }) {
    const [pages, setPages] = (0, react_1.useState)(null);
    const toast = (0, ui_1.useToast)();
    const [problem, setProblem] = (0, react_1.useState)('');
    (0, react_1.useEffect)(() => {
        let live = true;
        setPages(null);
        setProblem('');
        api_1.api.get('/cases/' + caseId + '/documents/' + doc.id + '/pages').then(data => { if (live)
            setPages(data); }).catch(e => { if (live)
            setProblem(e.message); });
        return () => { live = false; };
    }, [caseId, doc.id]);
    if (problem || pages?.length === 0)
        return (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: problem || 'No extracted text. Open the original page.' });
    const candLines = new Map((cand.lines || []).map((l, i) => [`${l.page}:${l.line}`, i]));
    if (!pages)
        return (0, jsx_runtime_1.jsx)("div", { style: { padding: 12 }, children: (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) });
    const p = pages.find(x => x.page === page) || pages[0];
    return (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("div", { className: "row", style: { padding: '8px 10px', borderBottom: '1px solid var(--border)' }, children: pages.map(x => (0, jsx_runtime_1.jsxs)("button", { className: (0, ui_1.cx)('chip', x.page === p.page && 'on'), onClick: () => setPage(x.page), children: ["p.", x.page] }, x.page)) }), (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", style: { padding: '6px 10px' }, children: [p.method, p.confidence != null && ` · OCR confidence ${p.confidence}% — verify against the page image`, " \u00B7 Lines in this candidate's record are marked; use \u2702 to split a wrongly combined record."] }), (0, jsx_runtime_1.jsx)("div", { className: "lines", children: p.text.split('\n').map((l, i) => {
                    const key = `${p.page}:${i + 1}`;
                    const inRec = candLines.has(key);
                    const hit = text && l.trim() && text.includes(l.trim());
                    return (0, jsx_runtime_1.jsxs)("div", { className: (0, ui_1.cx)(hit && 'hit'), style: inRec && !hit ? { borderLeftColor: 'var(--info)' } : undefined, children: [(0, jsx_runtime_1.jsx)("span", { className: "ln", children: i + 1 }), (0, jsx_runtime_1.jsx)("span", { style: { flex: 1 }, children: l || ' ' }), inRec && candLines.get(key) > 0 && (0, jsx_runtime_1.jsx)("button", { className: "btn ghost icon", style: { minHeight: 18, padding: 1 }, title: "Split the candidate record before this line", "aria-label": "Split here", onClick: async () => { if (!confirm('Split this candidate into two records at this line? The original is preserved as superseded.'))
                                    return; try {
                                    onSplit(await api_1.api.post(`/cases/${caseId}/candidates/${cand.id}/split`, { at_line: candLines.get(key) }));
                                    toast('Record split', 'ok');
                                }
                                catch (e) {
                                    toast(e.message, 'bad');
                                } }, children: (0, jsx_runtime_1.jsx)(lucide_react_1.Scissors, { size: 11 }) })] }, i);
                }) })] });
}
function SourcesTab({ caseId, c, cand, findings, onChanged }) {
    const [consent, setConsent] = (0, react_1.useState)(false);
    const [job, setJob] = (0, react_1.useState)(null);
    const [links, setLinks] = (0, react_1.useState)(null);
    const toast = (0, ui_1.useToast)();
    const { meta } = (0, App_1.useApp)();
    return (0, jsx_runtime_1.jsxs)("div", { style: { padding: 12 }, className: "col", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn primary sm", onClick: () => setConsent(true), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Globe, { size: 14 }), "Run public-source research"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: async () => setLinks(await api_1.api.get(`/research/links?name=${encodeURIComponent(cand.name)}`)), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Search, { size: 14 }), "Manual search links"] })] }), job && (0, jsx_runtime_1.jsx)(ui_1.JobPanel, { job: job, onCancel: () => api_1.api.post(`/jobs/${job.id}/cancel`) }), links && (0, jsx_runtime_1.jsxs)("details", { className: "section", open: true, children: [(0, jsx_runtime_1.jsx)("summary", { children: "Manual browser searches (not automatic integrations)" }), (0, jsx_runtime_1.jsx)("div", { className: "inner col", style: { gap: 4 }, children: links.map((l, i) => (0, jsx_runtime_1.jsxs)("a", { href: l.url, target: "_blank", rel: "noopener noreferrer", className: "small", children: [l.engine, " \u2014 ", l.topic, " ", (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 11 })] }, i)) })] }), findings.length === 0 && (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: "No external findings for this candidate", children: "Research results and manually recorded evidence appear here." }), Array.from(findings.reduce((m, f) => {
                const key = f.url ? JSON.stringify([f.url, f.title, f.extract, f.verification, f.is_simulated, f.analyst_comment, f.legal_stage]) : String(f.id);
                m.set(key, [...(m.get(key) || []), f]);
                return m;
            }, new Map()).values()).map(rows => {
                const cards = rows.map(f => (0, jsx_runtime_1.jsx)(FindingCard, { f: f, caseId: caseId, verification: meta.verification, onChanged: onChanged }, f.id));
                return rows.length === 1 ? cards[0] : (0, jsx_runtime_1.jsxs)("div", { children: [cards[0], (0, jsx_runtime_1.jsxs)("details", { className: "section", children: [(0, jsx_runtime_1.jsxs)("summary", { children: [rows.length - 1, " repeated captures of this source"] }), cards.slice(1)] })] }, rows[0].id);
            }), consent && (0, jsx_runtime_1.jsx)(ConsentModal, { caseId: caseId, cands: [cand], subjectType: c.subject_type, onClose: () => setConsent(false), onStarted: async (j) => {
                    setConsent(false);
                    setJob(j);
                    const done = await (0, api_1.waitJob)(j.id, setJob);
                    onChanged();
                    if (done.status === 'completed')
                        toast('Research finished — results are unverified leads', 'ok');
                } })] });
}
function FindingCard({ f, caseId, verification, onChanged, showCandidate }) {
    const [comment, setComment] = (0, react_1.useState)(f.analyst_comment || '');
    const toast = (0, ui_1.useToast)();
    const save = async (b) => { try {
        await api_1.api.patch(`/cases/${caseId}/findings/${f.id}`, b);
        onChanged();
        toast('Evidence updated', 'ok');
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    return (0, jsx_runtime_1.jsxs)("div", { className: "card", style: { padding: '10px 12px' }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", style: { alignItems: 'flex-start' }, children: [(0, jsx_runtime_1.jsxs)("div", { style: { flex: 1, minWidth: 0 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [f.is_simulated && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "SIMULATED" }), (0, jsx_runtime_1.jsx)("b", { style: { overflowWrap: 'anywhere' }, children: f.title })] }), (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [f.publisher || f.source, " \u00B7 ", f.published_at ? `${f.date_type || 'date'}: ${f.published_at}` : 'date not provided', " \u00B7 retrieved ", (0, api_1.fmtDate)(f.retrieved_at), showCandidate && ` · ${showCandidate}`] })] }), f.url && (0, jsx_runtime_1.jsxs)("a", { className: "btn sm", href: f.url, target: "_blank", rel: "noopener noreferrer", title: f.url, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 13 }), "Open"] })] }), f.extract && (0, jsx_runtime_1.jsx)("p", { className: "small", style: { margin: '6px 0' }, children: f.extract }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { gap: 5 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: api_1.VERIF_TONE[f.verification], children: f.verification }), f.legal_stage && (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "info", children: ["Keyword hint: ", f.legal_stage] }), (f.topic || []).map((t) => (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "outline", children: t }, t)), f.relevance && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "outline", children: f.relevance }), f.query && (0, jsx_runtime_1.jsxs)("span", { className: "tiny muted mono", children: ["q: ", f.query] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", style: { marginTop: 8 }, children: [(0, jsx_runtime_1.jsx)("select", { className: "input", style: { maxWidth: 230 }, value: f.verification, onChange: e => save({ verification: e.target.value }), "aria-label": "Verification status", children: verification.map(v => (0, jsx_runtime_1.jsx)("option", { children: v }, v)) }), (0, jsx_runtime_1.jsx)("input", { className: "input", placeholder: "Analyst comment (relevance, identity evidence, legal outcome)", value: comment, onChange: e => setComment(e.target.value) }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", disabled: comment === (f.analyst_comment || ''), onClick: () => save({ analyst_comment: comment }), children: "Save" })] }), f.provenance?.length > 1 && (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", style: { marginTop: 4 }, children: ["Also returned by: ", f.provenance.slice(1).map((p) => p.source).join(', ')] })] });
}
function ConsentModal({ caseId, cands, subjectType, onClose, onStarted, defaultCategories }) {
    const [cat, setCat] = (0, react_1.useState)(null);
    const [srcs, setSrcs] = (0, react_1.useState)([]);
    const [ok, setOk] = (0, react_1.useState)(false);
    const toast = (0, ui_1.useToast)();
    const disclose = (0, disclosure_1.useDisclose)();
    (0, react_1.useEffect)(() => { api_1.api.get('/research/catalogue').then(x => { setCat(x); setSrcs(x.sources.filter((s) => s.enabled && (!defaultCategories || defaultCategories.includes(s.category))).map((s) => s.name)); }); }, []);
    return (0, jsx_runtime_1.jsx)(ui_1.Modal, { title: "Confirm external data transfer", wide: true, onClose: onClose, footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: onClose, children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", disabled: !ok || !srcs.length, onClick: async () => { try {
                        const ids = cands.map(k => k.id);
                        const did = await disclose('research', caseId, { candidate_ids: ids, sources: srcs });
                        if (!did)
                            return;
                        onStarted(await api_1.api.post(`/cases/${caseId}/research`, { candidate_ids: ids, sources: srcs, disclosure_id: did }));
                    }
                    catch (e) {
                        toast(e.message, 'bad');
                    } }, children: "Review what is sent\u2026" })] }), children: !cat ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "warn", title: "What will be sent:", children: ["only the candidate name(s) ", cands.map(k => `“${k.name}”`).join(', '), " and simple variations, to the sources selected below. No customer profile data, report text or case identifiers are sent."] }), (0, jsx_runtime_1.jsx)("div", { className: "grid g2", children: cat.sources.map((s) => (0, jsx_runtime_1.jsxs)("label", { className: "check", title: s.description, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: srcs.includes(s.name), disabled: s.requires_key && !s.has_key, onChange: e => setSrcs(e.target.checked ? [...srcs, s.name] : srcs.filter(x => x !== s.name)) }), (0, jsx_runtime_1.jsxs)("span", { className: "small", children: [(0, jsx_runtime_1.jsx)("b", { children: s.name }), " ", (0, jsx_runtime_1.jsxs)("span", { className: "muted", children: ["\u00B7 ", s.category, s.requires_key && (s.has_key ? ' · key stored' : ' · needs key (API Management)'), s.paid_possible && ' · may incur cost'] })] })] }, s.name)) }), subjectType === 'corporate' && (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "PEP/RCA sources are skipped automatically for corporate cases; GLEIF runs only for corporate cases." }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: ok, onChange: e => setOk(e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "I confirm this external search is authorised for this investigation and permitted under our data-protection rules." })] }), (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "Results are unverified leads (\u201CSearch snippet only\u201D) until you open and verify the original source. Rate limits are respected; failed sources are reported, never treated as \u201Cno results\u201D." })] }) });
}
function SupervisorReview({ caseId, cand, onDone }) {
    const [sups, setSups] = (0, react_1.useState)([]);
    const [f, setF] = (0, react_1.useState)({ supervisor: '', pin: '', comment: '' });
    const toast = (0, ui_1.useToast)();
    (0, react_1.useEffect)(() => { api_1.api.get('/four-eyes').then(x => { setSups(x.supervisors); setF(v => ({ ...v, supervisor: x.supervisors[0]?.name || '' })); }); }, []);
    const send = async (outcome) => {
        try {
            onDone(await api_1.api.post(`/cases/${caseId}/decisions/${cand.decision.id}/review`, { ...f, outcome }));
            toast(`Supervisor review recorded: ${outcome}`, 'ok');
        }
        catch (e) {
            toast(e.message, 'bad');
        }
    };
    return (0, jsx_runtime_1.jsxs)("div", { style: { padding: '12px 14px', borderBottom: '1px solid var(--border)', background: 'var(--info-bg)' }, className: "col", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ShieldCheck, { size: 16 }), (0, jsx_runtime_1.jsx)("b", { children: "Supervisor approval required" }), (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: ["\u201C", cand.decision.label, "\u201D by ", cand.decision.analyst, ". A different, authorised person must approve or return it."] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)("select", { className: "input", style: { maxWidth: 200 }, value: f.supervisor, onChange: e => setF({ ...f, supervisor: e.target.value }), "aria-label": "Supervisor", children: sups.map(x => (0, jsx_runtime_1.jsx)("option", { children: x.name }, x.name)) }), (0, jsx_runtime_1.jsx)("input", { className: "input", type: "password", placeholder: "Supervisor PIN", style: { maxWidth: 160 }, value: f.pin, onChange: e => setF({ ...f, pin: e.target.value }), autoComplete: "off" }), (0, jsx_runtime_1.jsx)("input", { className: "input", placeholder: "Comment (required when returning)", value: f.comment, onChange: e => setF({ ...f, comment: e.target.value }) }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", disabled: !f.pin, onClick: () => send('Approved'), children: "Approve" }), (0, jsx_runtime_1.jsx)("button", { className: "btn danger", disabled: !f.pin, onClick: () => send('Returned to analyst'), children: "Return" })] })] });
}
const ORDER = ['incorrect', 'conflict', 'overstated', 'incomplete', 'clarified', 'confirmed'];
const VERDICT_TONE = { confirmed: 'ok', overstated: 'warn', incorrect: 'bad', incomplete: 'warn', clarified: 'info', conflict: 'bad' };
function ProviderCheck({ caseId, cand, onEvidence, onChanged }) {
    const pc = cand.assessment.provider_check;
    const toast = (0, ui_1.useToast)();
    const disclose = (0, disclosure_1.useDisclose)();
    const [ask, setAsk] = (0, react_1.useState)(false);
    const [busy, setBusy] = (0, react_1.useState)(false);
    const urls = (cand.attributes.urls || []).map((u) => u.value).filter((u) => u.startsWith('http') && !u.includes('worldcompliance.com/metawatch'));
    const run = async () => {
        setAsk(false);
        const did = await disclose('source_ages', caseId, { candidate_id: cand.id });
        if (!did)
            return;
        setBusy(true);
        try {
            const r = await api_1.api.post(`/cases/${caseId}/candidates/${cand.id}/source-ages`, { disclosure_id: did });
            const found = r.results.filter((x) => x.ages?.length).length;
            toast(found ? `Age found in ${found} source article(s)` : 'No age stated in the reachable source articles', found ? 'ok' : 'info');
            onChanged(r.candidate);
        }
        catch (e) {
            toast(e.message, 'bad');
        }
        finally {
            setBusy(false);
        }
    };
    const checks = cand.source_age_checks || [];
    return (0, jsx_runtime_1.jsxs)("details", { className: "section", open: true, style: { marginBottom: 12 }, children: [(0, jsx_runtime_1.jsxs)("summary", { children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ShieldCheck, { size: 15 }), "Provider result check \u2014 ", pc.provider, (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), pc.needs_review ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: pc.counts.incorrect ? 'bad' : 'warn', children: pc.counts.incorrect ? 'Provider result contradicted' : 'Provider result overstated' }) : (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "ok", children: "Consistent" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "inner", children: [(0, jsx_runtime_1.jsxs)("div", { className: "small", style: { marginBottom: 8 }, children: [(0, jsx_runtime_1.jsxs)("b", { children: [pc.headline, "."] }), " ", (0, jsx_runtime_1.jsx)("span", { className: "muted", children: "Each mark, score or age printed by the provider is re-checked against the values printed next to it." })] }), (0, jsx_runtime_1.jsx)("div", { className: "col", style: { gap: 6 }, children: [...pc.items].sort((x, y) => ORDER.indexOf(x.verdict) - ORDER.indexOf(y.verdict)).map((it, i) => (0, jsx_runtime_1.jsxs)("div", { style: { border: '1px solid var(--border)', borderLeft: `3px solid var(--${VERDICT_TONE[it.verdict] === 'info' ? 'border' : VERDICT_TONE[it.verdict]})`, borderRadius: 8, padding: '7px 10px', background: 'var(--surface)' }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", style: { gap: 8, flexWrap: 'wrap' }, children: [(0, jsx_runtime_1.jsx)("b", { className: "small", children: it.field }), it.provider !== pc.provider && (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: it.provider }), (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: VERDICT_TONE[it.verdict], children: it.label }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), it.url ? (0, jsx_runtime_1.jsx)("a", { className: "tiny", href: it.url, target: "_blank", rel: "noreferrer noopener", children: "open article" })
                                            : it.page ? (0, jsx_runtime_1.jsxs)("button", { className: "pg", onClick: () => onEvidence(cand.document_id, it.page), children: ["p.", it.page] }) : null] }), (0, jsx_runtime_1.jsxs)("div", { className: "tiny mono muted", style: { margin: '3px 0', wordBreak: 'break-word' }, children: ["Provider shows: ", it.provider_says] }), (0, jsx_runtime_1.jsx)("div", { className: "small", children: it.finding })] }, i)) }), urls.length > 0 && (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginTop: 10 }, children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn sm", disabled: busy, onClick: () => setAsk(true), children: [busy ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : null, "Check ages in the source articles (", Math.min(urls.length, 6), ")"] }), (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "News reports often give the person\u2019s age (\u201CName, 24,\u201D). With the article date this gives a birth period to compare with your customer." })] }), checks.length > 0 && (0, jsx_runtime_1.jsx)("div", { className: "col", style: { marginTop: 8, gap: 4 }, children: checks.map((x, i) => (0, jsx_runtime_1.jsxs)("div", { className: "tiny", children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: x.ages?.length ? 'info' : x.status === 'not reachable' ? 'bad' : '', children: x.status }), " ", (0, jsx_runtime_1.jsx)("a", { href: x.final_url || x.url, target: "_blank", rel: "noreferrer noopener", children: (x.final_url || x.url).replace(/^https?:\/\//, '').slice(0, 80) }), x.published && (0, jsx_runtime_1.jsxs)("span", { className: "muted", children: [" \u00B7 published ", x.published] }), x.error && (0, jsx_runtime_1.jsxs)("span", { className: "muted", children: [" \u00B7 ", x.error] })] }, i)) }), ask && (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: "Open the source articles?", onClose: () => setAsk(false), footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => setAsk(false), children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", onClick: run, children: "Open and check" })] }), children: [(0, jsx_runtime_1.jsxs)("p", { className: "small", children: ["The application will open these public links printed in the screening report and look for an age stated next to the listed person\u2019s name. ", (0, jsx_runtime_1.jsx)("b", { children: "No customer data is sent" }), " \u2014 only the pages are downloaded."] }), (0, jsx_runtime_1.jsx)("ul", { className: "small", children: urls.slice(0, 6).map((u) => (0, jsx_runtime_1.jsx)("li", { className: "mono", style: { wordBreak: 'break-all' }, children: u }, u)) })] })] })] });
}

},
"pages/MyWork":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MyWork;
const jsx_runtime_1 = require("react/jsx-runtime");
// My work: everything waiting for the signed-in person in one list, each item with its status and the next action.
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const App_1 = require("App");
const ui_1 = require("ui");
const GROUPS = [['risk', 'Overdue or at risk'], ['attention', 'Waiting for you'], ['in_progress', 'In progress'], ['not_started', 'Not started']];
function MyWork() {
    const { reloadCases, cases } = (0, App_1.useApp)();
    const toast = (0, ui_1.useToast)();
    const [w, setW] = (0, react_1.useState)(null);
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [scope, setScope] = (0, react_1.useState)('all');
    const [err, error] = (0, react_1.useState)("");
    const load = (0, react_1.useCallback)(async () => { try {
        setW(await api_1.api.get('/work'));
        error('');
    }
    catch (e) {
        error(e.message);
    } }, [toast]);
    (0, react_1.useEffect)(() => { load(); }, [load]);
    if (err)
        return (0, jsx_runtime_1.jsxs)("div", { role: "alert", children: [err, " ", (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: load, children: "Try again" })] });
    if (!w)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), "Loading your work\u2026"] });
    const items = w.items.filter((i) => scope === 'all' || (scope === 'unassigned' ? i.unassigned : !i.unassigned));
    const take = async (i) => {
        setBusy(true);
        try {
            await api_1.api.patch(`/cases/${i.case_id}/work`, { assignee: w.me, expected_assignee: null });
            toast(`${i.case_ref} is now yours`, 'ok');
            await load();
            reloadCases();
        }
        catch (e) {
            toast(e.message, 'bad');
        }
        finally {
            setBusy(false);
        }
    };
    const openDemo = async (quick) => {
        const demo = cases.find(x => x.is_demo && x.profile.customer_ref === (quick ? 'DEMO-PRACTICE-02' : 'DEMO-CUST-0001'));
        if (demo) {
            (0, App_1.go)('case/' + demo.id);
            return;
        }
        if (!confirm('Create a clearly labelled fictional training case in this workspace?'))
            return;
        setBusy(true);
        try {
            const r = await api_1.api.post(quick ? '/demo/practice' : '/demo/load');
            await reloadCases();
            (0, App_1.go)('case/' + r.case_id);
        }
        catch (e) {
            toast(e.message, 'bad');
        }
        finally {
            setBusy(false);
        }
    };
    return (0, jsx_runtime_1.jsxs)("div", { className: "desk", children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "My work", desc: "Screen customers, compare evidence and record your decisions.", actions: (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: () => (0, App_1.go)('new'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.PlusCircle, { size: 17 }), "New case"] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "home-layout", children: [(0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("h2", { children: "Work queue" }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: load, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.RefreshCw, { size: 14 }), "Refresh"] })] }), (0, jsx_runtime_1.jsx)("div", { className: "queue-tabs", children: ['all', 'mine', 'unassigned'].map(x => (0, jsx_runtime_1.jsxs)("button", { "aria-pressed": x === scope, onClick: () => setScope(x), children: [x === 'all' ? 'All' : x === 'mine' ? 'Mine' : 'Unassigned', " ", (0, jsx_runtime_1.jsx)("b", { children: w.items.filter((i) => x === 'all' || !!i.unassigned === (x === 'unassigned')).length })] }, x)) }), items.length === 0 && (0, jsx_runtime_1.jsx)(ui_1.Card, { children: (0, jsx_runtime_1.jsxs)(ui_1.Empty, { title: "No tasks in this view", children: [(0, jsx_runtime_1.jsx)("p", { children: "Open a case to continue or try a fictional screening." }), (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => (0, App_1.go)('cases'), children: "Browse cases" })] }) }), GROUPS.map(([k, label]) => {
                                const g = items.filter((i) => i.status === k);
                                if (!g.length)
                                    return null;
                                return (0, jsx_runtime_1.jsx)(ui_1.Card, { title: (0, jsx_runtime_1.jsx)("span", { className: "row nowrap", children: (0, jsx_runtime_1.jsx)(ui_1.StatusBadge, { status: k, children: label }) }), pad: false, children: g.map((i, n) => (0, jsx_runtime_1.jsxs)("div", { className: "work-item", children: [(0, jsx_runtime_1.jsxs)("div", { style: { minWidth: 0, flex: 1 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", style: { gap: 6 }, children: [i.case_ref && (0, jsx_runtime_1.jsx)("span", { className: "mono small", children: i.case_ref }), (0, jsx_runtime_1.jsx)("b", { className: "ellipsis", children: i.name || '' }), i.is_demo && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "DEMO" }), i.risk_level && (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: ui_1.RISK_TONE[i.risk_level], children: [i.risk_level, " risk"] })] }), (0, jsx_runtime_1.jsx)("div", { className: "small", children: i.title }), i.detail && (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: i.detail }), (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted row", style: { gap: 10 }, children: [i.age_days != null && (0, jsx_runtime_1.jsx)("span", { children: i.age_days === 0 ? 'Opened today' : 'Open ' + i.age_days + ' days' }), i.target_date && (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", style: { gap: 3 }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.CalendarClock, { size: 12 }), "Target ", i.target_date, i.overdue && (0, jsx_runtime_1.jsx)("b", { style: { color: 'var(--bad)' }, children: " \u2014 missed" })] })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", style: { gap: 6 }, children: [i.unassigned && (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", disabled: busy, onClick: () => take(i), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.UserPlus, { size: 14 }), "Assign to me"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm primary", onClick: () => (0, App_1.go)(i.link), children: [i.action, (0, jsx_runtime_1.jsx)(lucide_react_1.ArrowRight, { size: 14 })] })] })] }, n)) }, k);
                            }), cases.length > 0 && (0, jsx_runtime_1.jsxs)("section", { style: { marginTop: 14 }, children: [(0, jsx_runtime_1.jsx)("h2", { children: "Recent cases" }), (0, jsx_runtime_1.jsx)("div", { className: "recent", children: cases.slice(0, 3).map(x => (0, jsx_runtime_1.jsxs)("button", { className: "card card-pad", onClick: () => (0, App_1.go)("case/" + x.id), children: [(0, jsx_runtime_1.jsx)("b", { children: x.profile.full_name }), (0, jsx_runtime_1.jsxs)("span", { children: [x.ref, " \u00B7 ", x.status, " ", x.is_demo && "· Fictional"] })] }, x.id)) })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 14 }, children: [(0, jsx_runtime_1.jsxs)("section", { className: "card card-pad walkthrough", children: [(0, jsx_runtime_1.jsx)("div", { className: "eyebrow", children: "Getting started" }), (0, jsx_runtime_1.jsx)("h2", { children: "Screen a customer" }), (0, jsx_runtime_1.jsxs)("ol", { children: [(0, jsx_runtime_1.jsxs)("li", { children: [(0, jsx_runtime_1.jsx)("b", { children: "Open a case" }), (0, jsx_runtime_1.jsx)("span", { children: "Choose a customer or enter their details." })] }), (0, jsx_runtime_1.jsxs)("li", { children: [(0, jsx_runtime_1.jsx)("b", { children: "Add a report" }), (0, jsx_runtime_1.jsx)("span", { children: "Upload the PDF and check the extracted records." })] }), (0, jsx_runtime_1.jsxs)("li", { children: [(0, jsx_runtime_1.jsx)("b", { children: "Compare identities" }), (0, jsx_runtime_1.jsx)("span", { children: "Check possible matches and resolve follow-up items." })] }), (0, jsx_runtime_1.jsxs)("li", { children: [(0, jsx_runtime_1.jsx)("b", { children: "Record and report" }), (0, jsx_runtime_1.jsx)("span", { children: "Explain your decision, check approvals and export." })] })] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn", disabled: busy, onClick: () => openDemo(true), children: ["Practise one fictional case ", (0, jsx_runtime_1.jsx)(lucide_react_1.ArrowRight, { size: 15 })] }), (0, jsx_runtime_1.jsx)("button", { className: "btn ghost sm", disabled: busy, onClick: () => openDemo(false), children: "Explore four similar names" })] }), (0, jsx_runtime_1.jsxs)("details", { className: "section", children: [(0, jsx_runtime_1.jsx)("summary", { children: "Team workload and timing" }), (0, jsx_runtime_1.jsx)(TimeCard, {}), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Users, { size: 15 }), "Team"] }), children: [w.team.length === 0 ? (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: "No open cases." }) :
                                                (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Owner" }), (0, jsx_runtime_1.jsx)("th", { children: "Cases" }), (0, jsx_runtime_1.jsx)("th", { children: "Hits" }), (0, jsx_runtime_1.jsx)("th", { children: "Missed target" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: w.team.map((t) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { className: "small", children: t.name === w.me ? (0, jsx_runtime_1.jsxs)("b", { children: [t.name, " (you)"] }) : t.name }), (0, jsx_runtime_1.jsx)("td", { children: t.cases }), (0, jsx_runtime_1.jsx)("td", { children: t.hits }), (0, jsx_runtime_1.jsx)("td", { children: t.overdue ? (0, jsx_runtime_1.jsx)(ui_1.StatusBadge, { status: "risk", children: t.overdue }) : '0' })] }, t.name)) })] }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", style: { marginTop: 8 }, children: Object.entries(ui_1.STATUS).map(([k, v]) => (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", style: { gap: 6, marginTop: 4 }, children: [(0, jsx_runtime_1.jsx)(ui_1.StatusBadge, { status: k }), (0, jsx_runtime_1.jsx)("span", { children: v.help })] }, k)) })] })] })] })] })] });
}
// Time from opening a case to its last hit decision — the measure of whether the application saves time.
function TimeCard() {
    const [m, setM] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => { api_1.api.get('/metrics/time').then(setM).catch(() => { }); }, []);
    if (!m)
        return null;
    const max = Math.max(1, ...m.weeks.map((w) => w.median || 0), m.baseline_minutes || 0);
    const last = m.last_30_days;
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Timer, { size: 15 }), "Time to decision"] }), children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", style: { alignItems: 'baseline', gap: 6 }, children: [(0, jsx_runtime_1.jsx)("span", { style: { fontSize: 26, fontWeight: 700 }, children: last.median != null ? `${last.median} min` : '—' }), (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: ["median, last 30 days (", last.cases, " case", last.cases === 1 ? '' : 's', ")"] })] }), m.baseline_minutes ? (0, jsx_runtime_1.jsxs)("div", { className: "small", children: ["Before the application: ", (0, jsx_runtime_1.jsxs)("b", { children: [m.baseline_minutes, " min"] }), " (your own measurement)"] })
                : (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: "Enter your current average in Settings to compare." }), (0, jsx_runtime_1.jsx)("div", { className: "week-bars", "aria-label": "Median minutes per week", children: m.weeks.map((w) => (0, jsx_runtime_1.jsxs)("div", { className: "week-bar", title: `Week of ${w.week}: ${w.cases} case(s)${w.median != null ? `, median ${w.median} min` : ''}`, children: [(0, jsx_runtime_1.jsx)("div", { className: "fill", style: { height: `${Math.round(((w.median || 0) / max) * 100)}%` } }), (0, jsx_runtime_1.jsx)("span", { children: w.week.slice(5) })] }, w.week)) }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: m.note })] });
}

},
"pages/NewInvestigation":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.takePending = exports.pendingUploads = void 0;
exports.default = NewInvestigation;
const jsx_runtime_1 = require("react/jsx-runtime");
const disclosure_1 = require("disclosure");
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const App_1 = require("App");
const ui_1 = require("ui");
exports.pendingUploads = null;
const takePending = (id) => { if (exports.pendingUploads?.caseId === id) {
    const p = exports.pendingUploads;
    exports.pendingUploads = null;
    return p;
} return null; };
exports.takePending = takePending;
const IND = [
    ['full_name', 'Full legal name', true], ['first_name', 'First name'], ['middle_name', 'Middle name(s)'], ['last_name', 'Last name / surname'],
    ['aliases', 'Alternative names / aliases', false, 'Separate with ;'], ['maiden_name', 'Maiden / former name'], ['dob', 'Date of birth', false, 'YYYY-MM-DD, DD/MM/YYYY, MM/YYYY or YYYY'],
    ['birth_country', 'Country of birth'], ['father_name', 'Father’s name'], ['mother_name', 'Mother’s name'], ['employment_history', 'Employment history'],
    ['place_of_birth', 'Place of birth'], ['nationalities', 'Nationality / citizenship', false, 'Several? Separate with ;'], ['residence_country', 'Country of residence'],
    ['gender', 'Gender', false, 'Only where lawfully relevant'], ['occupation', 'Occupation'], ['employer', 'Employer'], ['address', 'Address'], ['customer_ref', 'Internal customer reference'],
];
const CORP = [
    ['full_name', 'Legal company name', true], ['trading_names', 'Trading names', false, 'Separate with ;'], ['aliases', 'Former / alternative names', false, 'Separate with ;'],
    ['registration_number', 'Registration number'], ['lei', 'Legal Entity Identifier (LEI)', false, '20 characters'], ['incorporation_date', 'Incorporation date'],
    ['jurisdiction', 'Jurisdiction of incorporation'], ['residence_country', 'Registered address country'], ['address', 'Registered address'],
    ['business_activity', 'Business activity'], ['directors', 'Directors', false, 'Separate with ;'], ['shareholders', 'Shareholders', false, 'Separate with ;'],
    ['ubos', 'Ultimate beneficial owners', false, 'Separate with ;'], ['customer_ref', 'Internal customer reference'],
];
function NewInvestigation() {
    const disclose = (0, disclosure_1.useDisclose)();
    const [more, setMore] = (0, react_1.useState)(false);
    const generation = (0, react_1.useRef)(0);
    const [type, setType] = (0, react_1.useState)('individual');
    const [p, setP] = (0, react_1.useState)({});
    const [ids, setIds] = (0, react_1.useState)([]);
    const [files, setFiles] = (0, react_1.useState)([]);
    const [ocr, setOcr] = (0, react_1.useState)(true);
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [err, setErr] = (0, react_1.useState)('');
    const saveKey = (0, react_1.useRef)('');
    const [uncertain, setUncertain] = (0, react_1.useState)(false);
    const [dups, setDups] = (0, react_1.useState)(null);
    const [over, setOver] = (0, react_1.useState)(false);
    const fileRef = (0, react_1.useRef)(null);
    const { reloadCases, setActiveCase } = (0, App_1.useApp)();
    const toast = (0, ui_1.useToast)();
    const fields = type === 'individual' ? IND : CORP;
    const set = (k, v) => setP(x => ({ ...x, [k]: v }));
    const [looking, setLooking] = (0, react_1.useState)(false);
    const [acct, setAcct] = (0, react_1.useState)('');
    const [riskLevel, setRiskLevel] = (0, react_1.useState)('');
    const [fromRegister, setFromRegister] = (0, react_1.useState)('');
    // Fill the form from the customer register (the firm's KYC record). The register is the source of truth, so its values replace what is in the form.
    const useRegister = (found) => {
        const prof = found.profile || {};
        setType(prof.subject_type === 'corporate' ? 'corporate' : 'individual');
        setP(Object.fromEntries(Object.entries(prof).filter(([k, v]) => !['id_numbers', 'subject_type'].includes(k) && v != null).map(([k, v]) => [k, String(v)])));
        setIds(prof.id_numbers || []);
        setMore(true);
        setRiskLevel(found.risk_level || '');
        setFromRegister(prof.customer_ref || '');
        toast('Customer loaded from the register', 'ok');
    };
    (0, react_1.useEffect)(() => {
        const saved = sessionStorage.getItem('register-profile');
        if (saved) {
            sessionStorage.removeItem('register-profile');
            try {
                useRegister(JSON.parse(saved));
            }
            catch { /* ignore */ }
        }
    }, []);
    const lookup = async () => {
        if (looking || busy || acct.trim().length < 2)
            return;
        if ((Object.values(p).some(Boolean) || ids.length) && !confirm('Replace the current profile with the register entry?'))
            return;
        setLooking(true);
        try {
            const r = await api_1.api.get(`/register/lookup?account=${encodeURIComponent(acct)}`);
            if (r.found)
                useRegister(r);
            else
                toast('No customer with this number in the register', 'warn');
        }
        catch (e) {
            toast(e.message, 'bad');
        }
        finally {
            setLooking(false);
        }
    };
    const submit = async (allow = false) => {
        if (busy || reading || looking)
            return;
        if (!p.full_name?.trim()) {
            setErr('Enter the customer’s legal name.');
            return;
        }
        if (!allow && preview && (preview.conflicts.length || preview.reports.some((r) => r.customer?.full_name && r.customer.full_name.toLowerCase() !== p.full_name.trim().toLowerCase())) && !confirm('Customer details differ. Have you verified that every report belongs to this customer?'))
            return;
        setErr('');
        setBusy(true);
        try {
            const profile = { subject_type: type, ...Object.fromEntries(Object.entries(p).filter(([k, v]) => v?.trim() && (k === 'additional_info' || fields.some(f => f[0] === k)))) };
            if (type === 'individual' && ids.some(i => i.number.trim()))
                profile.id_numbers = ids.filter(i => i.number.trim());
            if (!saveKey.current)
                saveKey.current = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
            const r = await api_1.api.post('/cases', { profile, allow_duplicate: allow, risk_level: riskLevel || null, request_id: saveKey.current });
            setUncertain(false);
            if (r.check_warning)
                toast('Case ' + r.ref + ' saved. ' + r.check_warning, 'warn');
            if (r.already_saved) {
                await reloadCases();
                setActiveCase(r.id);
                toast('Reconnected to saved case ' + r.ref + '. Check the report list after processing.', 'ok');
                if (files.length) {
                    exports.pendingUploads = { caseId: r.id, files, ocr };
                    (0, App_1.go)('analysis/' + r.id);
                }
                else
                    (0, App_1.go)('case/' + r.id);
                return;
            }
            if (r.duplicates) {
                setDups(r.duplicates);
                return;
            }
            if (r.search_token) {
                try {
                    const permit = await disclose('customer_research', r.id, { token: r.search_token });
                    if (permit)
                        await api_1.api.post('/cases/' + r.id + '/customer-research', { token: r.search_token, disclosure_id: permit });
                }
                catch (e) {
                    toast('Case saved. Public search needs attention. ' + e.message, 'warn');
                }
            }
            await reloadCases();
            setActiveCase(r.id);
            toast(`Case ${r.ref} created`, 'ok');
            if (files.length) {
                exports.pendingUploads = { caseId: r.id, files, ocr };
                (0, App_1.go)(`analysis/${r.id}`);
            }
            else
                (0, App_1.go)(`case/${r.id}`);
        }
        catch (e) {
            if (e.status === 0 || e.status >= 500 || !e.status) {
                setUncertain(true);
                setErr('Save could not be confirmed. Your details and files are still in this form. Retry here to check the same submission. If the service has stopped, reopen AML Intelligence and check Cases first.');
            }
            else
                setErr(e.message);
        }
        finally {
            setBusy(false);
        }
    };
    const [preview, setPreview] = (0, react_1.useState)(null);
    const [reading, setReading] = (0, react_1.useState)(false);
    const addFiles = async (fl) => {
        if (!fl)
            return;
        const add = Array.from(fl).filter(x => x.name.toLowerCase().endsWith('.pdf'));
        if (add.length !== fl.length)
            toast('Only PDF reports can be added.', 'warn');
        const all = [...files, ...add];
        setFiles(all);
        if (!add.length)
            return;
        const n = ++generation.current;
        setPreview(null);
        setReading(true);
        try {
            const fd = new FormData();
            all.forEach(f => fd.append('files', f));
            const pv = await api_1.api.post('/reports/preview', fd);
            if (n === generation.current)
                setPreview(pv);
        }
        catch (e) {
            if (n === generation.current)
                toast('Preview unavailable. ' + e.message, 'bad');
        }
        finally {
            if (n === generation.current)
                setReading(false);
        }
    };
    const switchType = (t) => {
        if (t === type)
            return;
        if ((Object.values(p).some(Boolean) || ids.length) && !confirm('Clear the current profile and start a different customer type?'))
            return;
        setP({});
        setIds([]);
        setType(t);
        setRiskLevel('');
        setFromRegister('');
        setAcct('');
        setMore(false);
    };
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "New case", desc: "Record only the information needed for this authorised investigation. Leave unknown fields blank \u2014 nothing is inferred." }), (0, jsx_runtime_1.jsxs)("div", { className: "grid", style: { gridTemplateColumns: 'minmax(0, 3fr) minmax(300px, 2fr)', alignItems: 'start' }, children: [(0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "1 \u00B7 Customer profile", actions: (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsxs)("button", { className: `btn sm ${type === 'individual' ? 'dark' : ''}`, onClick: () => switchType('individual'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.User, { size: 14 }), "Individual"] }), (0, jsx_runtime_1.jsxs)("button", { className: `btn sm ${type === 'corporate' ? 'dark' : ''}`, onClick: () => switchType('corporate'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Building2, { size: 14 }), "Corporate entity"] })] }), children: [(0, jsx_runtime_1.jsxs)("form", { className: "row nowrap", style: { marginBottom: 12 }, onSubmit: e => { e.preventDefault(); lookup(); }, children: [(0, jsx_runtime_1.jsx)("input", { className: "input", disabled: looking || busy, value: acct, onChange: e => setAcct(e.target.value), placeholder: "Account or customer number", "aria-label": "Account number" }), looking && (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), (0, jsx_runtime_1.jsxs)("button", { className: "btn", style: { flexShrink: 0 }, disabled: looking || busy || acct.trim().length < 2, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.BookUser, { size: 15 }), "Load from register"] })] }), fromRegister && (0, jsx_runtime_1.jsx)("div", { style: { marginBottom: 10 }, children: (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "info", children: ["Filled from the customer register (account ", fromRegister, ")", riskLevel ? `; register risk rating: ${riskLevel}` : '', ". Check anything you change against the KYC file."] }) }), (0, jsx_runtime_1.jsxs)("form", { onSubmit: e => { e.preventDefault(); submit(); }, className: "grid g2", children: [fields.filter(([k]) => more || ['full_name', 'customer_ref', 'dob', 'nationalities', 'registration_number', 'jurisdiction'].includes(k)).map(([k, label, req, hint]) => (0, jsx_runtime_1.jsx)(ui_1.Field, { label: label, required: !!req, hint: hint, style: k === 'address' ? { gridColumn: '1 / -1' } : undefined, children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: p[k] || '', onChange: e => set(k, e.target.value), required: !!req, autoComplete: "off" }) }, k)), (0, jsx_runtime_1.jsx)("button", { type: "button", className: "btn sm", style: { gridColumn: '1 / -1', justifySelf: 'start' }, "aria-expanded": more, onClick: () => setMore(!more), children: more ? 'Hide additional details' : 'More customer details' }), type === 'individual' && (0, jsx_runtime_1.jsxs)("div", { style: { gridColumn: '1 / -1' }, className: "col", children: [(0, jsx_runtime_1.jsx)("div", { className: "small muted", children: "Local lists are checked on creation. You can add ID scans and photos in Case overview after saving." }), (0, jsx_runtime_1.jsx)("label", { className: "small", style: { fontWeight: 600 }, children: "Identification numbers \u00B7 optional" }), ids.map((it, i) => (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)("select", { className: "input", style: { maxWidth: 200 }, value: it.type, onChange: e => setIds(ids.map((x, j) => j === i ? { ...x, type: e.target.value } : x)), children: ['Passport', 'National ID', 'Residence permit', 'Tax ID', 'Other'].map(t => (0, jsx_runtime_1.jsx)("option", { children: t }, t)) }), (0, jsx_runtime_1.jsx)("input", { className: "input", placeholder: "Number", value: it.number, onChange: e => setIds(ids.map((x, j) => j === i ? { ...x, number: e.target.value } : x)) }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: "btn ghost icon", onClick: () => setIds(ids.filter((_, j) => j !== i)), "aria-label": "Remove", children: (0, jsx_runtime_1.jsx)(lucide_react_1.X, { size: 15 }) })] }, i)), (0, jsx_runtime_1.jsx)("div", { children: (0, jsx_runtime_1.jsx)("button", { type: "button", className: "btn sm", onClick: () => setIds([...ids, { type: 'Passport', number: '' }]), children: "Add identification number" }) })] }), more && (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Additional identifying information", style: { gridColumn: '1 / -1' }, children: (0, jsx_runtime_1.jsx)("textarea", { className: "input", style: { minHeight: 60 }, value: p.additional_info || '', onChange: e => set('additional_info', e.target.value) }) }), err && (0, jsx_runtime_1.jsx)("div", { style: { gridColumn: '1 / -1' }, children: (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: err }) }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { gridColumn: '1 / -1' }, children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn primary", disabled: busy || reading || looking, children: [busy && (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), uncertain ? 'Retry this save' : 'Create case', files.length ? ` and analyse ${files.length} report(s)` : ''] }), (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "A unique case reference is assigned automatically. Duplicate customers are detected before saving." })] })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 14 }, children: [(0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "2 \u00B7 Screening reports", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.FileUp, { size: 16 }), children: [(0, jsx_runtime_1.jsxs)("div", { className: `dropzone ${over ? 'over' : ''}`, onClick: () => fileRef.current?.click(), onDragOver: e => { e.preventDefault(); setOver(true); }, onDragLeave: () => setOver(false), onDrop: e => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files); }, role: "button", tabIndex: 0, onKeyDown: e => e.key === 'Enter' && fileRef.current?.click(), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileUp, { size: 26 }), (0, jsx_runtime_1.jsx)("div", { children: (0, jsx_runtime_1.jsx)("b", { children: "Choose or drop PDF reports" }) }), (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: "Add reports now for automatic analysis, or save the case and upload later." })] }), (0, jsx_runtime_1.jsx)("input", { ref: fileRef, type: "file", accept: "application/pdf,.pdf", multiple: true, hidden: true, onChange: e => { addFiles(e.target.files); e.target.value = ""; } }), reading && (0, jsx_runtime_1.jsxs)("div", { className: "row small", style: { marginTop: 8 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), "Reading report(s)\u2026"] }), preview && (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { marginTop: 10, gap: 6 }, children: [preview.reports.map((r, i) => (0, jsx_runtime_1.jsxs)("div", { className: "small", children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: r.provider === 'Not recognised' ? '' : 'info', children: r.provider }), " ", r.file, " \u2014 ", r.candidates.length, " listed record(s)", Object.keys(r.customer).length > 0 ? (0, jsx_runtime_1.jsxs)("span", { className: "muted", children: [" \u00B7 screened for ", (0, jsx_runtime_1.jsx)("b", { children: r.customer.full_name }), r.customer.dob ? `, DOB ${r.customer.dob}` : ''] }) : (0, jsx_runtime_1.jsx)("span", { className: "muted", children: " \u00B7 no customer details in this format" })] }, i)), preview.conflicts.map((c, i) => (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: c }, i)), Object.keys(preview.profile).length > 0 && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "info", children: ["Verify these details against the customer file. ", type === 'individual' && !fromRegister && !preview.conflicts.length && !Object.values(p).some(Boolean) && !ids.length && (0, jsx_runtime_1.jsx)("button", { type: "button", className: "btn sm", onClick: () => { const { id_numbers, subject_type, ...rest } = preview.profile; setP(Object.fromEntries(Object.entries(rest).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)]))); setIds(id_numbers || []); setMore(true); }, children: "Use report details" })] }), preview.register?.found && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: preview.register.differences.length ? 'warn' : 'info', title: "This account is in the customer register.", children: [preview.register.differences.length ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["The register differs from the report on: ", preview.register.differences.join(', '), ". Check which is right. "] }) : (0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: "Its KYC data (full date of birth, occupation, ID) usually settles a year-only match. " }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: "btn sm", style: { marginLeft: 6 }, onClick: () => useRegister(preview.register), children: "Use the register\u2019s KYC data" })] }), preview.register && !preview.register.found && (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "The report\u2019s account number is not in the customer register." })] }), files.map((f, i) => (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", style: { marginTop: 8 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { children: "PDF" }), (0, jsx_runtime_1.jsx)("span", { className: "ellipsis", style: { flex: 1 }, children: f.name }), (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: [(f.size / 1024).toFixed(0), " KB"] }), (0, jsx_runtime_1.jsx)("button", { className: "btn ghost icon", onClick: () => { generation.current++; setReading(false); setPreview(null); setFiles(files.filter((_, j) => j !== i)); }, "aria-label": "Remove file", children: (0, jsx_runtime_1.jsx)(lucide_react_1.X, { size: 14 }) })] }, i)), (0, jsx_runtime_1.jsxs)("label", { className: "check", style: { marginTop: 10 }, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: ocr, onChange: e => setOcr(e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { className: "small", children: "Use local OCR for scanned pages (if Tesseract is installed). Files are processed by your AML server." })] })] }), (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", title: "Uploaded reports are untrusted data.", children: "They are processed locally in an isolated process; any instructions embedded in a report are ignored and flagged." })] })] }), dups && (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: "Possible duplicate customer", onClose: () => setDups(null), footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => setDups(null), children: "Go back" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", onClick: () => { setDups(null); submit(true); }, children: "Create a separate case anyway" })] }), children: [(0, jsx_runtime_1.jsx)("p", { children: "These cases may describe this customer. Open an existing case to check its reports. Opening it does not apply the new form or attach these files." }), dups.map(d => (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { padding: '6px 0' }, children: [(0, jsx_runtime_1.jsx)("span", { className: "mono", children: d.ref }), (0, jsx_runtime_1.jsx)("b", { children: d.name }), (0, jsx_runtime_1.jsx)(ui_1.Badge, { children: d.status }), (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: d.reason }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => { setActiveCase(d.id); (0, App_1.go)(`case/${d.id}`); }, children: "Open" })] }, d.id))] })] });
}

},
"pages/News":function(require,exports,module){
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.SourceAlerts = SourceAlerts;
exports.NewsInbox = NewsInbox;
exports.SourceCatalogue = SourceCatalogue;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const ui_1 = require("ui");
const auth_1 = require("auth");
const PRIO_TONE = { Critical: 'bad', High: 'warn', Medium: 'info', Informational: '' };
const STATUS_TONE = { Historical: '', New: 'info', Assigned: 'purple', 'Awaiting review': 'warn', Closed: 'ok' };
const EVENT_LABEL = {
    published: 'Published (new)', imported_historical: 'Imported as historical', full_text_retrieved: 'Full text retrieved', amended: 'Amended by publisher',
    review_started: 'Brought into review', assigned: 'Assigned', comment: 'Comment', evidence_added: 'Evidence added', priority_overridden: 'Priority overridden',
    entity_linked: 'Entity linked', entity_removed: 'Entity removed', closure_proposed: 'Closure proposed', review_approved: 'Closure approved',
    review_returned: 'Returned to owner', reopened: 'Reopened',
};
const VIEWS = [
    { key: 'new', label: 'New since my last review' }, { key: 'mine', label: 'Assigned to me' }, { key: 'awaiting', label: 'Awaiting review' },
    { key: 'overdue', label: 'Overdue' }, { key: 'applicability', label: 'Applicability to confirm' }, { key: 'open', label: 'All open' }, { key: 'all', label: 'Everything' }, { key: 'historical', label: 'Historical' },
];
function useJob(onDone) {
    const [job, setJob] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => {
        if (!job || ['completed', 'failed', 'cancelled'].includes(job.status))
            return;
        const t = setTimeout(async () => { const j = await api_1.api.get(`/jobs/${job.id}`); setJob(j); if (['completed', 'failed'].includes(j.status))
            onDone(); }, 700);
        return () => clearTimeout(t);
    }, [job, onDone]);
    return [job, setJob];
}
function SourceAlerts({ alerts, unavailable = [] }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    if (!alerts?.length && !unavailable?.length)
        return null;
    const failing = alerts.filter(a => a.status === 'Failing'), stale = alerts.filter(a => a.status === 'Stale');
    return (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { marginBottom: 12 }, children: [alerts.length > 0 && (alerts.length <= 2 ? alerts.map((a, i) => (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: a.tone === 'bad' ? 'bad' : 'warn', title: `${a.source}: ${a.status}.`, children: a.detail }, i))
                : (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "bad", title: `${failing.length} channel(s) failing${stale.length ? `, ${stale.length} stale` : ''}. The last successful data is still shown.`, children: [(0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => setOpen(!open), children: open ? 'Hide details' : 'Show details' }), open && (0, jsx_runtime_1.jsx)("ul", { className: "small", style: { margin: '6px 0 0 18px' }, children: alerts.map((a, i) => (0, jsx_runtime_1.jsxs)("li", { children: [(0, jsx_runtime_1.jsx)("b", { children: a.source }), " \u2014 ", a.detail] }, i)) })] })), unavailable.length > 0 && (0, jsx_runtime_1.jsxs)("details", { className: "section", children: [(0, jsx_runtime_1.jsxs)("summary", { children: [unavailable.length, " channels require manual checks"] }), (0, jsx_runtime_1.jsxs)("div", { className: "inner", children: [(0, jsx_runtime_1.jsx)("p", { className: "small", children: "These publishers restrict automated reading. Open the source and import relevant publications." }), unavailable.map((u) => (0, jsx_runtime_1.jsx)("a", { href: u.url, target: "_blank", rel: "noreferrer noopener", style: { marginRight: 12 }, children: u.source }, u.source_id)), (0, jsx_runtime_1.jsxs)("div", { className: "small", style: { marginTop: 4 }, children: ["Save the page or PDF and import it under ", (0, jsx_runtime_1.jsx)("b", { children: "Check a regulator" }), ", or drop the file into its import folder."] })] })] })] });
}
function NewsInbox({ id, scope = 'regulators' }) {
    const toast = (0, ui_1.useToast)();
    const isOfac = scope === 'ofac';
    const isAll = scope === 'all';
    const ofacSide = (s) => isAll || ((s.authority || 'ofac') === 'ofac') === isOfac;
    const [ov, setOv] = (0, react_1.useState)(null);
    const [cov, setCov] = (0, react_1.useState)([]);
    const [view, setView] = (0, react_1.useState)(localStorage.getItem(`news-view-${scope}`) || localStorage.getItem('news-view') || 'new');
    const [f, setF] = (0, react_1.useState)(() => { try {
        return JSON.parse(localStorage.getItem(`news-filter-${scope}`) || '{}');
    }
    catch {
        return {};
    } });
    const [items, setItems] = (0, react_1.useState)(null);
    const [authCounts, setAuthCounts] = (0, react_1.useState)({});
    const [entSummary, setEntSummary] = (0, react_1.useState)([]);
    const [sel, setSel] = (0, react_1.useState)(id ?? null);
    const loadOv = (0, react_1.useCallback)(async () => { setOv(await api_1.api.get('/news/overview')); if (!isOfac)
        setCov(await api_1.api.get('/news/coverage')); }, [isOfac]);
    const load = (0, react_1.useCallback)(async () => {
        const qs = new URLSearchParams({ view, ...(isAll ? {} : { scope }), ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)) });
        const r = await api_1.api.get(`/news/items?${qs}`);
        setItems(r.items);
        setAuthCounts(r.authority_counts || {});
        setEntSummary(r.entity_summary || []);
        setOv((o) => o ? { ...o, counts: r.counts } : o);
    }, [view, f, scope, isAll]);
    (0, react_1.useEffect)(() => { loadOv(); }, [loadOv]);
    (0, react_1.useEffect)(() => { localStorage.setItem(`news-view-${scope}`, view); localStorage.setItem(`news-filter-${scope}`, JSON.stringify(f)); load(); }, [load, view, f, scope]);
    const [job, setJob] = useJob((0, react_1.useCallback)(() => { loadOv(); load(); }, [loadOv, load]));
    const refreshAll = async () => {
        const src = ov.sources.filter((s) => s.enabled && s.channel_kind !== 'manual' && ofacSide(s));
        if (!src.length)
            return toast('All sources are switched off in the source catalogue', 'bad');
        let first = null;
        for (const s of src) {
            try {
                const j = await api_1.api.post(`/news/sources/${s.id}/refresh`);
                if (!first) {
                    first = j;
                    setJob(j);
                }
            }
            catch (e) {
                toast(`${s.name}: ${e.message}`, 'bad');
            }
        }
        toast(`Checking ${src.length} sources in the background`, 'ok');
    };
    if (!ov)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), "Loading\u2026"] });
    const c = ov.counts;
    const inScope = (sid) => ofacSide(ov.sources.find((x) => x.id === sid) || {});
    const alerts = ov.alerts.filter((a) => inScope(a.source_id)), unavailable = ov.unavailable.filter((u) => inScope(u.source_id));
    const regulators = ov.authorities.filter((a) => (isAll || a.key !== 'ofac') && (!f.jurisdiction || a.jurisdiction === f.jurisdiction));
    const covOf = (k) => cov.find((x) => x.key === k);
    const chosen = f.authority ? covOf(f.authority) : null;
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: isAll ? 'Updates — sanctions and regulators' : isOfac ? 'OFAC Sanctions News & Team Inbox' : 'Regulators News & Team Inbox', desc: isAll ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["Sanctions additions, changes and removals (UN, EU, UK, OFAC) and publications from financial regulators, in one place. Every update links to its official source; ", (0, jsx_runtime_1.jsx)("b", { children: "Sources & coverage" }), " shows what is covered and when each source was last checked. You are signed in as ", (0, jsx_runtime_1.jsx)("b", { children: ov.me }), "."] })
                    : isOfac
                        ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["OFAC recent actions and Federal Register documents: sanctions additions, removals and amendments, general licences, guidance and enforcement. A news item never changes any screening result. You are signed in as ", (0, jsx_runtime_1.jsx)("b", { children: ov.me }), "."] })
                        : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["Check new notices, guidance and enforcement actions from your tracked regulators. You are signed in as ", (0, jsx_runtime_1.jsx)("b", { children: ov.me }), "."] }), actions: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: async () => { await api_1.api.post('/news/read-all'); load(); window.dispatchEvent(new Event('news-changed')); toast('Everything marked as read for you', 'ok'); }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.CheckCheck, { size: 15 }), "Mark all as read"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: refreshAll, disabled: !ov.settings.enabled, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.RefreshCw, { size: 15 }), "Check sources now"] })] }) }), !ov.settings.enabled && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", title: "Regulatory news is switched off.", children: "Turn it on in Source Catalogue \u2192 Settings." }), (0, jsx_runtime_1.jsx)(SourceAlerts, { alerts: alerts, unavailable: unavailable }), !isOfac && (0, jsx_runtime_1.jsxs)("div", { className: "card card-pad", style: { marginBottom: 12 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", style: { gap: 12, alignItems: 'flex-end' }, children: [isAll && (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Jurisdiction", style: { minWidth: 200 }, children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: f.jurisdiction || '', onChange: e => setF({ ...f, jurisdiction: e.target.value, authority: '', source: '' }), "aria-label": "Jurisdiction", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "All jurisdictions" }), (ov.jurisdictions || []).map((j) => (0, jsx_runtime_1.jsx)("option", { children: j }, j))] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: isAll ? 'Authority' : 'Check a regulator', style: { minWidth: 340 }, children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: f.authority || '', onChange: e => setF({ ...f, authority: e.target.value, source: '' }), "aria-label": "Regulator", children: [(0, jsx_runtime_1.jsxs)("option", { value: "", children: [isAll ? 'All authorities' : 'All regulators', " (", regulators.reduce((n, a) => n + (authCounts[a.key]?.in_view || 0), 0), " in this view)"] }), regulators.map((a) => {
                                            const cv = covOf(a.key);
                                            return (0, jsx_runtime_1.jsxs)("option", { value: a.key, children: [a.short, " \u2014 ", a.jurisdiction, " \u00B7 ", authCounts[a.key]?.in_view || 0, " in this view \u00B7 ", authCounts[a.key]?.total || 0, " stored", cv ? ` · ${cv.overall}` : ''] }, a.key);
                                        })] }) }), !isAll && (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Check one of our entities", style: { minWidth: 340 }, children: (0, jsx_runtime_1.jsx)("select", { className: "input", value: f.entity || '', onChange: e => setF({ ...f, entity: e.target.value }), "aria-label": "Our entity", disabled: !entSummary.length, children: entSummary.length === 0 ? (0, jsx_runtime_1.jsx)("option", { value: "", children: "No entities yet \u2014 add them in Source Catalogue \u2192 Our entities" }) : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "All entities" }), entSummary.map((e) => (0, jsx_runtime_1.jsxs)("option", { value: e.name, children: [e.name, e.regulator ? ` (${e.regulator})` : '', " \u00B7 ", e.open, " open \u00B7 ", e.to_confirm, " to confirm \u00B7 ", e.applies, " applies"] }, e.name))] }) }) }), (f.authority || f.entity || f.jurisdiction) && (0, jsx_runtime_1.jsx)("button", { className: "btn sm ghost", onClick: () => setF({ ...f, authority: '', entity: '', source: '', jurisdiction: '' }), children: "Show all" })] }), chosen && (0, jsx_runtime_1.jsxs)("div", { className: "reg-summary", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("b", { children: chosen.name }), (0, jsx_runtime_1.jsx)("span", { className: "muted small", children: chosen.jurisdiction }), (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: chosen.overall.startsWith('Covered') ? 'ok' : chosen.overall.startsWith('Partly') ? 'warn' : chosen.overall.startsWith('Unavailable') ? 'bad' : 'info', children: chosen.overall }), (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: ["Last successful check: ", chosen.last_success ? (0, api_1.fmtDate)(chosen.last_success) : 'never'] }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: async () => { for (const ch of chosen.channels.filter((x) => x.enabled)) {
                                            try {
                                                setJob(await api_1.api.post(`/news/sources/${ch.id}/refresh`));
                                            }
                                            catch (e) {
                                                toast(e.message, 'bad');
                                            }
                                        } }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.RefreshCw, { size: 14 }), "Check ", chosen.short, " now"] })] }), (0, jsx_runtime_1.jsx)("div", { className: "small muted", style: { margin: '4px 0' }, children: chosen.remit }), (0, jsx_runtime_1.jsx)("div", { className: "row", style: { gap: 6 }, children: chosen.channels.map((ch) => (0, jsx_runtime_1.jsxs)("span", { className: "small", title: ch.status.label + (ch.last_error ? ' — ' + ch.last_error : ''), children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: ch.status.tone, children: ch.status.kind === 'live' ? 'Live' : ch.status.kind === 'unavailable' ? 'Unavailable' : ch.status.kind === 'failing' ? 'Failing' : ch.status.kind === 'off' ? 'Off' : 'Not yet verified' }), " ", channelName(ch, chosen.short), ch.shared ? ` (${ch.items})` : ''] }, ch.id)) }), chosen.manual.length > 0 && (0, jsx_runtime_1.jsxs)("div", { className: "small", style: { marginTop: 6 }, children: [(0, jsx_runtime_1.jsx)("b", { children: "Check manually:" }), " ", chosen.manual.map((m) => (0, jsx_runtime_1.jsx)("a", { href: m.url, target: "_blank", rel: "noreferrer noopener", style: { marginRight: 12 }, children: m.name }, m.url))] }), (0, jsx_runtime_1.jsx)(ImportBox, { authority: chosen.key, short: chosen.short, drop: ov.drop_folder, manual: chosen.manual_import?.[0], onDone: () => { loadOv(); load(); window.dispatchEvent(new Event('news-changed')); } })] })] }), job && !['completed'].includes(job.status) && (0, jsx_runtime_1.jsx)("div", { style: { marginBottom: 12 }, children: (0, jsx_runtime_1.jsx)(ui_1.JobPanel, { job: job }) }), ov.sources.filter(ofacSide).every((s) => !s.last_success) && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "info", title: "No publications yet.", children: ["Press ", (0, jsx_runtime_1.jsx)("b", { children: "Check sources now" }), ". The first import is labelled ", (0, jsx_runtime_1.jsx)("i", { children: "historical" }), " and does not notify anyone; anything published after that appears under ", (0, jsx_runtime_1.jsx)("b", { children: "New since my last review" }), "."] }), (0, jsx_runtime_1.jsx)(ui_1.Tabs, { value: view, onChange: setView, tabs: VIEWS.filter(v => !(isOfac && v.key === 'applicability')).map(v => ({ key: v.key, label: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [v.label, c[v.key] > 0 && (0, jsx_runtime_1.jsx)("em", { className: (0, ui_1.cx)('count', v.key === 'overdue' && 'bad'), children: c[v.key] })] }) })) }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { margin: '10px 0' }, children: [(0, jsx_runtime_1.jsxs)("select", { className: "input sm", value: f.source || '', onChange: e => setF({ ...f, source: e.target.value }), "aria-label": "Channel", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "All channels" }), ov.sources.filter((s) => ofacSide(s) && (!f.authority || (s.authorities || [s.authority]).includes(f.authority))).map((s) => (0, jsx_runtime_1.jsx)("option", { value: s.id, children: s.name }, s.id))] }), !isOfac && (0, jsx_runtime_1.jsxs)("select", { className: "input sm", value: f.category || '', onChange: e => setF({ ...f, category: e.target.value }), "aria-label": "Sanctions change", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Any sanctions change" }), ['additions', 'amendments', 'removals'].map(k => (0, jsx_runtime_1.jsx)("option", { value: k, children: ov.categories[k] }, k))] }), (0, jsx_runtime_1.jsxs)("select", { className: "input sm", value: f.doc_type || '', onChange: e => setF({ ...f, doc_type: e.target.value }), "aria-label": "Document type", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Any type" }), ov.doc_types.map((t) => (0, jsx_runtime_1.jsx)("option", { children: t }, t))] }), (0, jsx_runtime_1.jsxs)("select", { className: "input sm", value: f.tag || '', onChange: e => setF({ ...f, tag: e.target.value }), "aria-label": "Topic", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Any topic" }), ov.tags.map((t) => (0, jsx_runtime_1.jsx)("option", { children: t }, t))] }), (0, jsx_runtime_1.jsxs)("label", { className: "check small", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: !!f.watch, onChange: e => setF({ ...f, watch: e.target.checked ? '1' : '' }) }), "Watchlist hits"] }), (0, jsx_runtime_1.jsxs)("select", { className: "input sm", value: f.priority || '', onChange: e => setF({ ...f, priority: e.target.value }), "aria-label": "Priority", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Any priority" }), ov.priorities.map((p) => (0, jsx_runtime_1.jsx)("option", { children: p }, p))] }), (0, jsx_runtime_1.jsxs)("select", { className: "input sm", value: f.owner || '', onChange: e => setF({ ...f, owner: e.target.value }), "aria-label": "Owner", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Any owner" }), ov.team.map((m) => (0, jsx_runtime_1.jsx)("option", { children: m.name }, m.name))] }), isOfac && ov.entities.length > 0 && (0, jsx_runtime_1.jsxs)("select", { className: "input sm", value: f.entity || '', onChange: e => setF({ ...f, entity: e.target.value }), "aria-label": "Entity", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Any entity" }), ov.entities.map((m) => (0, jsx_runtime_1.jsx)("option", { children: m.name }, m.name))] }), (0, jsx_runtime_1.jsx)("label", { className: "small muted", children: "From" }), (0, jsx_runtime_1.jsx)("input", { className: "input sm", type: "date", value: f.date_from || '', onChange: e => setF({ ...f, date_from: e.target.value }) }), (0, jsx_runtime_1.jsx)("label", { className: "small muted", children: "to" }), (0, jsx_runtime_1.jsx)("input", { className: "input sm", type: "date", value: f.date_to || '', onChange: e => setF({ ...f, date_to: e.target.value }) }), (0, jsx_runtime_1.jsx)("input", { className: "input sm", placeholder: "Search titles\u2026", value: f.q || '', onChange: e => setF({ ...f, q: e.target.value }), style: { minWidth: 180 } }), Object.values(f).some(Boolean) && (0, jsx_runtime_1.jsx)("button", { className: "btn sm ghost", onClick: () => setF({}), children: "Clear all filters" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "grid", style: { gridTemplateColumns: 'minmax(340px, 38%) 1fr', alignItems: 'start' }, children: [(0, jsx_runtime_1.jsx)("div", { className: "card", style: { maxHeight: 'calc(100vh - 330px)', overflow: 'auto' }, children: items === null ? (0, jsx_runtime_1.jsxs)("div", { className: "card-pad row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), "Loading\u2026"] }) : items.length === 0
                            ? (0, jsx_runtime_1.jsx)(ui_1.Empty, { icon: (0, jsx_runtime_1.jsx)(lucide_react_1.Inbox, { size: 28 }), title: "Nothing here", children: view === 'new' ? 'You have read everything published since your last review.' : 'No items match this view and filters.' })
                            : items.map(it => (0, jsx_runtime_1.jsxs)("button", { className: (0, ui_1.cx)('news-row', sel === it.id && 'selected', it.unread && 'unread'), onClick: () => setSel(it.id), children: [(0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", style: { gap: 6 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: PRIO_TONE[it.priority], children: it.priority }), (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: STATUS_TONE[it.review_status], children: it.review_status }), it.review_renewed && (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "warn", title: "The publisher changed this notice after it was reviewed", children: ["Amended v", it.version, " \u2014 review renewed"] }), it.overdue && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "bad", children: "Overdue" }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), it.unread && !it.historical && (0, jsx_runtime_1.jsx)("span", { className: "dot", title: "Unread by you" })] }), (0, jsx_runtime_1.jsx)("div", { className: "news-title", children: it.title }), (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [(0, api_1.fmtDay)(it.published), " \u00B7 ", (0, jsx_runtime_1.jsx)("b", { children: it.authority_short }), " \u00B7 ", it.source.replace(/^.*? — /, ''), it.owner ? ` · owner ${it.owner}` : '', it.due ? ` · due ${(0, api_1.fmtDay)(it.due)}` : ''] }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { gap: 4, marginTop: 4 }, children: [it.doc_type && (0, jsx_runtime_1.jsxs)("span", { className: (0, ui_1.cx)('tag', 'type', it.doc_type === 'Consultation' && 'proposal'), title: it.binding, children: [it.doc_type, it.doc_type === 'Consultation' ? ' — not binding' : ''] }), it.tags.slice(0, 4).map((t) => (0, jsx_runtime_1.jsx)("span", { className: "tag", children: t.tag }, t.tag)), it.watch.map((w) => (0, jsx_runtime_1.jsxs)("span", { className: "tag watch", title: `Matched “${w.term}”`, children: ["\u2605 ", w.name] }, w.name)), it.impact.length > 0 && (0, jsx_runtime_1.jsxs)("span", { className: "tag impact", title: it.impact.map((i) => i.basis.join(' ')).join(' | '), children: ["Possibly affects: ", it.impact.map((i) => i.entity).join(', ')] })] })] }, it.id)) }), (0, jsx_runtime_1.jsx)("div", { children: sel ? (0, jsx_runtime_1.jsx)(NewsItem, { iid: sel, ov: ov, onChanged: () => { load(); } }, sel) : (0, jsx_runtime_1.jsx)(ui_1.Card, { children: (0, jsx_runtime_1.jsx)(ui_1.Empty, { icon: (0, jsx_runtime_1.jsx)(lucide_react_1.Inbox, { size: 28 }), title: "Select an item", children: "Choose a publication on the left to see what changed and what to do next." }) }) })] })] });
}
function NewsItem({ iid, ov, onChanged }) {
    const toast = (0, ui_1.useToast)();
    const [d, setD] = (0, react_1.useState)(null);
    const [version, setVersion] = (0, react_1.useState)(null);
    const [modal, setModal] = (0, react_1.useState)(null);
    const [form, setForm] = (0, react_1.useState)({});
    const [comment, setComment] = (0, react_1.useState)('');
    const load = (0, react_1.useCallback)(async () => {
        const r = await api_1.api.get(`/news/items/${iid}${version ? `?version=${version}` : ''}`);
        setD(r);
        if (r.unread && !version) {
            await api_1.api.post(`/news/items/${iid}/read`, { version: r.version });
            onChanged();
            window.dispatchEvent(new Event('news-changed'));
        }
    }, [iid, version, onChanged]);
    (0, react_1.useEffect)(() => { load(); }, [load]);
    const act = async (action, body = {}, msg) => {
        try {
            const r = await api_1.api.post(`/news/items/${iid}/${action}`, body);
            setD(r);
            setModal(null);
            setForm({});
            onChanged();
            if (msg)
                toast(msg, 'ok');
        }
        catch (e) {
            toast(e.message, 'bad');
        }
    };
    if (!d)
        return (0, jsx_runtime_1.jsx)(ui_1.Card, { children: (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), "Loading\u2026"] }) });
    const c = d.content;
    const reviewers = ov.reviewers.map((name) => ({ name }));
    return (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 12 }, children: [(0, jsx_runtime_1.jsxs)(ui_1.Card, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", style: { alignItems: 'flex-start' }, children: [(0, jsx_runtime_1.jsxs)("div", { style: { flex: 1 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", style: { gap: 6, marginBottom: 6 }, children: [(0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: PRIO_TONE[d.priority], title: d.priority_reason, children: [d.priority, " \u2014 ", d.priority_meaning] }), (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: STATUS_TONE[d.review_status], children: d.review_status }), d.review_renewed && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "warn", children: "Review renewed \u2014 amended" }), d.overdue && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "bad", children: "Overdue" }), d.doc_type && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: d.doc_type === 'Consultation' ? 'purple' : d.doc_type === 'Final rule' ? 'bad' : '', title: `Why: ${d.doc_type_reason}`, children: d.doc_type }), d.binding && (0, jsx_runtime_1.jsx)("span", { className: "small muted", title: `Why: ${d.doc_type_reason}`, children: d.binding })] }), (0, jsx_runtime_1.jsx)("h2", { style: { margin: '2px 0 6px' }, children: c.title }), (0, jsx_runtime_1.jsxs)("div", { className: "small muted", children: [(0, jsx_runtime_1.jsx)("b", { children: d.authority_short }), " (", d.jurisdiction, ") \u00B7 ", d.source, " \u00B7 publisher category ", (0, jsx_runtime_1.jsx)("b", { children: d.official_category || 'not stated' }), d.reference ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u00B7 reference ", (0, jsx_runtime_1.jsx)("b", { children: d.reference.value }), " ", (0, jsx_runtime_1.jsxs)("span", { className: "tiny", children: ["(", d.reference.location, ")"] })] }) : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u00B7 reference ", (0, jsx_runtime_1.jsx)("span", { className: "tiny", children: "not stated" })] })] }), (d.tags.length > 0 || d.watch.length > 0) && (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { gap: 4, marginTop: 6 }, children: [d.tags.map((t) => (0, jsx_runtime_1.jsx)("span", { className: "tag", title: `Matched “${t.term}”`, children: t.tag }, t.tag)), d.watch.map((w) => (0, jsx_runtime_1.jsxs)("span", { className: "tag watch", title: `Matched “${w.term}”`, children: ["\u2605 ", w.name] }, w.name))] })] }), (0, jsx_runtime_1.jsxs)("a", { className: "btn", href: d.url, target: "_blank", rel: "noreferrer noopener", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 15 }), "Open original"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "kv-grid", style: { marginTop: 12 }, children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: "Published" }), (0, jsx_runtime_1.jsx)("b", { children: c.dates?.published ? (0, api_1.fmtDay)(c.dates.published) : 'Not stated' })] }), (0, jsx_runtime_1.jsx)(DateCell, { label: "Effective date", value: c.dates?.effective, ev: c.date_evidence?.effective }), (0, jsx_runtime_1.jsx)(DateCell, { label: "Consultation closes", value: c.dates?.consultation_closes, ev: c.date_evidence?.consultation_closes }), (0, jsx_runtime_1.jsx)(DateCell, { label: "Compliance deadline", value: c.dates?.compliance_deadline, ev: c.date_evidence?.compliance_deadline }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: "Retrieved" }), (0, jsx_runtime_1.jsx)("b", { children: (0, api_1.fmtDate)(d.versions.find((v) => v.version === d.shown_version)?.fetched_at) })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: "Owner / due" }), (0, jsx_runtime_1.jsxs)("b", { children: [d.owner || (0, jsx_runtime_1.jsx)("span", { className: "muted", children: "Unassigned" }), d.due ? ` · ${(0, api_1.fmtDay)(d.due)}` : ''] })] })] }), c.proposed_dates && Object.keys(c.proposed_dates).length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", title: "Dates proposed in this consultation \u2014 not legal dates:", children: Object.entries(c.proposed_dates).map(([k, v]) => (0, jsx_runtime_1.jsxs)("div", { className: "small", children: [k === 'effective' ? 'Proposed effective date' : 'Proposed deadline', ": ", (0, jsx_runtime_1.jsx)("b", { children: (0, api_1.fmtDay)(v.value) }), " \u2014 \u201C", v.quote, "\u201D ", (0, jsx_runtime_1.jsxs)("span", { className: "tiny muted", children: ["(", v.location, ")"] })] }, k)) }), d.versions.length > 1 && (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginTop: 10 }, children: [(0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "Versions:" }), d.versions.map((v) => (0, jsx_runtime_1.jsxs)("button", { className: (0, ui_1.cx)('chip', d.shown_version === v.version && 'on'), onClick: () => setVersion(v.version), children: ["v", v.version, " \u00B7 ", (0, api_1.fmtDay)(v.fetched_at)] }, v.version))] }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginTop: 12 }, children: [d.actions.start_review && (0, jsx_runtime_1.jsx)("button", { className: "btn primary", onClick: () => act('start-review', {}, 'Brought into review'), children: "Bring into review" }), d.actions.assign && (0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: () => { setForm({ owner: d.owner || ov.me, due: d.due || '' }); setModal('assign'); }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.UserPlus, { size: 15 }), "Assign"] }), d.actions.propose_closure && (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => { setForm({ outcome: ov.closure_outcomes[0] }); setModal('close'); }, children: "Propose closure" }), d.actions.review && (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: () => { setForm({ outcome: 'Approved', supervisor: reviewers[0]?.name || '' }); setModal('review'); }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ShieldCheck, { size: 15 }), "Reviewer decision"] }), d.actions.reopen && (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => setModal('reopen'), children: "Reopen" }), d.actions.priority && (0, jsx_runtime_1.jsx)("button", { className: "btn ghost", onClick: () => { setForm({ priority: d.priority }); setModal('priority'); }, children: "Change priority" }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsx)("button", { className: "btn ghost sm", onClick: async () => { await api_1.api.post(`/news/items/${iid}/read`, { unread: true }); onChanged(); window.dispatchEvent(new Event('news-changed')); toast('Marked as unread for you', 'ok'); }, children: "Mark unread" })] })] }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "What changed", children: [d.diff && d.shown_version > 1 && (0, jsx_runtime_1.jsxs)("div", { style: { marginBottom: 10 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "small", children: [(0, jsx_runtime_1.jsxs)("b", { children: ["Compared with version ", d.shown_version - 1, ":"] }), " ", d.diff.added, " line(s) added, ", d.diff.removed, " removed."] }), (0, jsx_runtime_1.jsx)("div", { className: "diff", children: d.diff.changes.slice(0, 80).map((x, i) => (0, jsx_runtime_1.jsxs)("div", { className: x.op, children: [x.op === 'added' ? '+ ' : '− ', x.text] }, i)) })] }), c.summary?.length > 0 && (0, jsx_runtime_1.jsx)("ul", { className: "small", style: { margin: '0 0 8px 18px' }, children: c.summary.map((s) => (0, jsx_runtime_1.jsx)("li", { children: s }, s)) }), c.manual_import && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "info", title: `Imported manually from “${c.manual_import.file}”`, children: ["By ", c.manual_import.imported_by, " on ", (0, api_1.fmtDate)(c.manual_import.imported_at), " (", c.manual_import.via, ")", c.manual_import.saved_from ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u00B7 saved from ", (0, jsx_runtime_1.jsx)("a", { href: c.manual_import.saved_from, target: "_blank", rel: "noreferrer noopener", children: c.manual_import.saved_from })] }) : '', c.manual_import.email_from ? ` · email from ${c.manual_import.email_from}${c.manual_import.email_date ? ' (' + c.manual_import.email_date + ')' : ''}` : '', ". SHA-256 ", c.manual_import.sha256.slice(0, 16), "\u2026"] }), !c.detail_fetched && (c.manual_import
                        ? (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", children: "Imported from a saved listing page \u2014 open the original for the full text, or import the document itself." })
                        : (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: "Only the listing entry was retrieved so far \u2014 the full notice text will be read at the next check." })), c.abstract && (0, jsx_runtime_1.jsx)("p", { className: "small", children: c.abstract }), c.sections?.length > 0 && (0, jsx_runtime_1.jsxs)("details", { children: [(0, jsx_runtime_1.jsxs)("summary", { className: "small", children: ["Full notice text (", c.body_lines.length, " lines) \u2014 publication text, shown as received"] }), (0, jsx_runtime_1.jsx)("div", { className: "notice-text", children: c.body_lines.map((l, i) => (0, jsx_runtime_1.jsx)("div", { children: l }, i)) })] }), !c.sections?.length && c.body_lines?.length > 0 && (0, jsx_runtime_1.jsxs)("details", { children: [(0, jsx_runtime_1.jsxs)("summary", { className: "small", children: ["Publication text (", c.body_lines.length, " lines) \u2014 shown as received; instructions inside it are never acted upon"] }), (0, jsx_runtime_1.jsx)("div", { className: "notice-text", children: c.body_lines.map((l, i) => (0, jsx_runtime_1.jsx)("div", { children: l }, i)) })] }), c.links?.length > 0 && (0, jsx_runtime_1.jsx)("div", { className: "row", style: { marginTop: 8 }, children: c.links.map((l) => (0, jsx_runtime_1.jsxs)("a", { className: "small", href: l.url, target: "_blank", rel: "noreferrer noopener", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Link2, { size: 12 }), " ", l.text || l.url] }, l.url)) })] }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Why it may matter \u00B7 suggested action", children: [(0, jsx_runtime_1.jsx)("div", { className: "tiny muted", style: { marginBottom: 6 }, children: d.suggestions.label }), (0, jsx_runtime_1.jsx)("div", { className: "small", children: (0, jsx_runtime_1.jsx)("b", { children: "Why it may matter" }) }), (0, jsx_runtime_1.jsx)("ul", { className: "small", style: { margin: '2px 0 8px 18px' }, children: d.suggestions.why.map((w) => (0, jsx_runtime_1.jsx)("li", { children: w }, w)) }), (0, jsx_runtime_1.jsx)("div", { className: "small", children: (0, jsx_runtime_1.jsx)("b", { children: "Suggested action" }) }), (0, jsx_runtime_1.jsx)("ul", { className: "small", style: { margin: '2px 0 8px 18px' }, children: d.suggestions.actions.map((w) => (0, jsx_runtime_1.jsx)("li", { children: w }, w)) }), (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: ["Priority reason: ", d.priority_reason] })] }), (0, jsx_runtime_1.jsx)(EntityPanel, { d: d, ov: ov, act: act, reviewers: reviewers }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Review history, comments and evidence", children: [(0, jsx_runtime_1.jsx)("div", { className: "timeline", children: d.events.map((e) => (0, jsx_runtime_1.jsxs)("div", { className: "tl-item", children: [(0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [(0, api_1.fmtDate)(e.ts), " \u00B7 ", e.actor] }), (0, jsx_runtime_1.jsxs)("div", { className: "small", children: [(0, jsx_runtime_1.jsx)("b", { children: EVENT_LABEL[e.kind] || e.kind }), e.owner && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u2192 ", e.owner, e.due ? `, due ${(0, api_1.fmtDay)(e.due)}` : ''] }), e.outcome && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u2014 ", e.outcome] }), e.after && e.before && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u2014 ", e.before, " \u2192 ", e.after] }), e.entity && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u2014 ", e.entity, ": ", e.applicability] }), (e.from_version && e.to_version) ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u2014 v", e.from_version, " \u2192 v", e.to_version, ", status ", e.status_before, " \u2192 ", e.status_after] }) : null] }), (e.text || e.reason || e.comment || e.note) && (0, jsx_runtime_1.jsx)("div", { className: "small", style: { whiteSpace: 'pre-wrap' }, children: e.text || e.reason || e.comment || e.note }), e.filename && (0, jsx_runtime_1.jsxs)("div", { className: "tiny", children: ["File: ", e.filename] })] }, e.id)) }), (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", style: { marginTop: 10, alignItems: 'flex-start' }, children: [(0, jsx_runtime_1.jsx)("textarea", { className: "input", placeholder: "Add a comment for the team\u2026", value: comment, onChange: e => setComment(e.target.value), style: { minHeight: 54, flex: 1 } }), (0, jsx_runtime_1.jsx)("button", { className: "btn", disabled: comment.trim().length < 2, onClick: async () => { await act('comment', { text: comment }); setComment(''); }, children: "Comment" })] }), (0, jsx_runtime_1.jsx)(EvidenceBox, { iid: iid, d: d, onAdded: (r) => { setD(r); onChanged(); } })] }), modal === 'assign' && (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: "Assign", onClose: () => setModal(null), footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => setModal(null), children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", onClick: () => act('assign', form, 'Assigned'), children: "Assign" })] }), children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Owner", children: (0, jsx_runtime_1.jsx)("select", { className: "input", value: form.owner, onChange: e => setForm({ ...form, owner: e.target.value }), children: ov.team.map((m) => (0, jsx_runtime_1.jsx)("option", { children: m.name }, m.name)) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Internal due date (optional)", hint: "An internal target \u2014 not a statutory deadline.", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "date", value: form.due || '', onChange: e => setForm({ ...form, due: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Note (optional)", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: form.reason || '', onChange: e => setForm({ ...form, reason: e.target.value }) }) })] }), modal === 'close' && (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: "Propose closure", onClose: () => setModal(null), footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => setModal(null), children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", onClick: () => act('propose-closure', form, 'Sent for review'), children: "Send for review" })] }), children: [(0, jsx_runtime_1.jsx)("p", { className: "small muted", children: "A reviewer (a supervisor other than you) must approve the closure." }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Outcome", children: (0, jsx_runtime_1.jsx)("select", { className: "input", value: form.outcome, onChange: e => setForm({ ...form, outcome: e.target.value }), children: ov.closure_outcomes.map((o) => (0, jsx_runtime_1.jsx)("option", { children: o }, o)) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Reason", required: true, children: (0, jsx_runtime_1.jsx)("textarea", { className: "input", value: form.reason || '', onChange: e => setForm({ ...form, reason: e.target.value }), placeholder: "What you checked and why no further action (or which action) is needed." }) })] }), modal === 'review' && (0, jsx_runtime_1.jsx)(ui_1.Modal, { title: "Reviewer decision", onClose: () => setModal(null), footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => setModal(null), children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", onClick: () => act('review', form, form.outcome === 'Approved' ? 'Closed' : 'Returned to owner'), children: "Confirm" })] }), children: reviewers.length === 0 ? (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: "No reviewers yet. Add supervisors under Security (name + PIN) \u2014 they act as reviewers." }) : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Reviewer", children: (0, jsx_runtime_1.jsx)("select", { className: "input", value: form.supervisor, onChange: e => setForm({ ...form, supervisor: e.target.value }), children: reviewers.map((m) => (0, jsx_runtime_1.jsx)("option", { children: m.name }, m.name)) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "PIN", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "password", autoComplete: "off", value: form.pin || '', onChange: e => setForm({ ...form, pin: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Decision", children: (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "radio", checked: form.outcome === 'Approved', onChange: () => setForm({ ...form, outcome: 'Approved' }) }), "Approve closure"] }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "radio", checked: form.outcome === 'Returned', onChange: () => setForm({ ...form, outcome: 'Returned' }) }), "Return to owner"] })] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Comment", children: (0, jsx_runtime_1.jsx)("textarea", { className: "input", value: form.comment || '', onChange: e => setForm({ ...form, comment: e.target.value }) }) })] }) }), modal === 'reopen' && (0, jsx_runtime_1.jsx)(ui_1.Modal, { title: "Reopen", onClose: () => setModal(null), footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => setModal(null), children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", onClick: () => act('reopen', form, 'Reopened'), children: "Reopen" })] }), children: (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Reason", required: true, children: (0, jsx_runtime_1.jsx)("textarea", { className: "input", value: form.reason || '', onChange: e => setForm({ ...form, reason: e.target.value }) }) }) }), modal === 'priority' && (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: "Change priority", onClose: () => setModal(null), footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => setModal(null), children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", onClick: () => act('priority', form, 'Priority changed'), children: "Save" })] }), children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Priority", children: (0, jsx_runtime_1.jsx)("select", { className: "input", value: form.priority, onChange: e => setForm({ ...form, priority: e.target.value }), children: ov.priorities.map((p) => (0, jsx_runtime_1.jsxs)("option", { value: p, children: [p, " \u2014 ", ov.priority_meaning[p]] }, p)) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Reason", required: true, children: (0, jsx_runtime_1.jsx)("textarea", { className: "input", value: form.reason || '', onChange: e => setForm({ ...form, reason: e.target.value }) }) })] })] });
}
function DateCell({ label, value, ev }) {
    return (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: label }), value ? (0, jsx_runtime_1.jsxs)("b", { title: ev ? `“${ev.quote}” (${ev.location})` : '', children: [(0, api_1.fmtDay)(value), ev && (0, jsx_runtime_1.jsxs)("span", { className: "tiny muted", children: [" \u00B7 ", ev.location] })] })
                : (0, jsx_runtime_1.jsx)("b", { children: (0, jsx_runtime_1.jsx)("span", { className: "muted", children: "Not stated" }) }), ev && (0, jsx_runtime_1.jsxs)("span", { className: "tiny muted quote", children: ["\u201C", ev.quote.slice(0, 140), ev.quote.length > 140 ? '…' : '', "\u201D"] })] });
}
function EntityPanel({ d, ov, act, reviewers }) {
    const [form, setForm] = (0, react_1.useState)(null);
    const decided = (name) => d.entities.find((e) => e.entity.toLowerCase() === name.toLowerCase() && e.applicability !== 'Unconfirmed');
    const suggestions = d.impact.filter((i) => !decided(i.entity) || decided(i.entity).stale);
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Our entities that might be affected", actions: ov.entities.length > 0 && (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => setForm({ entity: ov.entities[0].name, applicability: 'Unconfirmed' }), children: "Link entity" }), children: [suggestions.length > 0 && (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 8, marginBottom: 10 }, children: [suggestions.map((i) => (0, jsx_runtime_1.jsxs)("div", { className: "impact-box", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("b", { children: i.entity }), (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "info", children: "Possibly affected \u2014 unconfirmed" }), (0, jsx_runtime_1.jsxs)("span", { className: "tiny muted", children: ["match: ", i.certainty] }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => setForm({ entity: i.entity, applicability: 'Applies' }), children: "Reviewer: confirm" })] }), (0, jsx_runtime_1.jsx)("ul", { className: "small", style: { margin: '4px 0 0 18px' }, children: i.basis.map((b) => (0, jsx_runtime_1.jsx)("li", { children: b }, b)) })] }, i.entity)), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: "Suggestions come from the entity set-up (regulator, licence type, services, client types). A reviewer decides applicability." })] }), ov.entities.length === 0 ? (0, jsx_runtime_1.jsxs)("div", { className: "small muted", children: ["No licensed entities are configured yet \u2014 add them under Source Catalogue \u2192 Our entities. Applicability stays ", (0, jsx_runtime_1.jsx)("b", { children: "unconfirmed" }), " until a reviewer decides."] })
                : d.entities.length === 0 ? (suggestions.length ? null : (0, jsx_runtime_1.jsxs)("div", { className: "small muted", children: ["No entity linked or suggested. Applicability: ", (0, jsx_runtime_1.jsx)("b", { children: "unconfirmed" }), "."] }))
                    : (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Entity" }), (0, jsx_runtime_1.jsx)("th", { children: "Applicability" }), (0, jsx_runtime_1.jsx)("th", { children: "Reason" }), (0, jsx_runtime_1.jsx)("th", { children: "By" }), (0, jsx_runtime_1.jsx)("th", {})] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: d.entities.map((e) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: e.entity }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: e.applicability === 'Applies' ? 'warn' : e.applicability === 'Does not apply' ? 'ok' : 'info', children: e.applicability }), e.stale && (0, jsx_runtime_1.jsxs)("div", { className: "tiny bad-text", children: ["Decided on v", e.version || 1, " \u2014 the publication changed; confirm again"] })] }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: e.reason || '—' }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: e.by }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("button", { className: "btn ghost icon sm", "aria-label": "Remove link", onClick: () => act('entity', { entity: e.entity, applicability: 'Remove' }), children: (0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 14 }) }) })] }, e.entity)) })] }), form && (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: "Link entity", onClose: () => setForm(null), footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => setForm(null), children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", onClick: async () => { await act('entity', form, 'Saved'); setForm(null); }, children: "Save" })] }), children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Entity", children: (0, jsx_runtime_1.jsx)("select", { className: "input", value: form.entity, onChange: e => setForm({ ...form, entity: e.target.value }), children: ov.entities.map((m) => (0, jsx_runtime_1.jsx)("option", { children: m.name }, m.name)) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Applicability", hint: "\u201CApplies\u201D and \u201CDoes not apply\u201D are reviewer decisions and need a supervisor PIN.", children: (0, jsx_runtime_1.jsx)("select", { className: "input", value: form.applicability, onChange: e => setForm({ ...form, applicability: e.target.value }), children: ov.applicability.map((a) => (0, jsx_runtime_1.jsx)("option", { children: a === 'Unconfirmed' ? 'Possibly affected (unconfirmed)' : a }, a)) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Reason", children: (0, jsx_runtime_1.jsx)("textarea", { className: "input", value: form.reason || '', onChange: e => setForm({ ...form, reason: e.target.value }) }) }), form.applicability !== 'Unconfirmed' && (0, jsx_runtime_1.jsxs)("div", { className: "grid cols-2", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Reviewer", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: form.supervisor || '', onChange: e => setForm({ ...form, supervisor: e.target.value }), children: [(0, jsx_runtime_1.jsx)("option", { value: "" }), reviewers.map((m) => (0, jsx_runtime_1.jsx)("option", { children: m.name }, m.name))] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "PIN", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "password", autoComplete: "off", value: form.pin || '', onChange: e => setForm({ ...form, pin: e.target.value }) }) })] })] })] });
}
function EvidenceBox({ iid, d, onAdded }) {
    const toast = (0, ui_1.useToast)();
    const [note, setNote] = (0, react_1.useState)('');
    const [url, setUrl] = (0, react_1.useState)('');
    const [file, setFile] = (0, react_1.useState)(null);
    const add = async () => {
        const fd = new FormData();
        fd.append('note', note);
        fd.append('url', url);
        if (file)
            fd.append('file', file);
        try {
            onAdded(await api_1.api.post(`/news/items/${iid}/evidence`, fd));
            setNote('');
            setUrl('');
            setFile(null);
            toast('Evidence added', 'ok');
        }
        catch (e) {
            toast(e.message, 'bad');
        }
    };
    return (0, jsx_runtime_1.jsxs)("div", { style: { marginTop: 12 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "small", children: [(0, jsx_runtime_1.jsx)("b", { children: "Evidence" }), " ", (0, jsx_runtime_1.jsx)("span", { className: "muted", children: "(stored encrypted; cannot be edited or deleted)" })] }), d.evidence.map((e) => (0, jsx_runtime_1.jsxs)("div", { className: "row small", style: { marginTop: 4 }, children: [(0, jsx_runtime_1.jsxs)("span", { className: "muted", children: [(0, api_1.fmtDate)(e.ts), " \u00B7 ", e.actor] }), e.has_file && (0, jsx_runtime_1.jsx)("button", { className: "pg", onClick: () => (0, api_1.download)(`/news/items/${iid}/evidence/${e.id}`, e.filename), children: e.filename }), e.url && (0, jsx_runtime_1.jsx)("a", { href: e.url, target: "_blank", rel: "noreferrer noopener", children: e.url.slice(0, 60) }), e.note && (0, jsx_runtime_1.jsx)("span", { children: e.note })] }, e.id)), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginTop: 6 }, children: [(0, jsx_runtime_1.jsx)("input", { className: "input sm", placeholder: "Note", value: note, onChange: e => setNote(e.target.value), style: { flex: 1, minWidth: 160 } }), (0, jsx_runtime_1.jsx)("input", { className: "input sm", placeholder: "https://link (optional)", value: url, onChange: e => setUrl(e.target.value), style: { flex: 1, minWidth: 160 } }), (0, jsx_runtime_1.jsxs)("label", { className: "btn sm", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileUp, { size: 14 }), file ? file.name.slice(0, 24) : 'File', (0, jsx_runtime_1.jsx)("input", { type: "file", hidden: true, onChange: e => setFile(e.target.files?.[0] || null) })] }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", disabled: !note && !url && !file, onClick: add, children: "Add evidence" })] })] });
}
// ------------------------------------------------------------------ source catalogue, entities, team
function SourceCatalogue() {
    const toast = (0, ui_1.useToast)();
    const { auth } = (0, auth_1.useAuth)();
    const [ov, setOv] = (0, react_1.useState)(null);
    const [tab, setTab] = (0, react_1.useState)('coverage');
    const [cov, setCov] = (0, react_1.useState)(null);
    const load = (0, react_1.useCallback)(async () => { setOv(await api_1.api.get('/news/overview')); setCov(await api_1.api.get('/news/coverage')); }, []);
    (0, react_1.useEffect)(() => { load(); }, [load]);
    const [job, setJob] = useJob(load);
    if (!ov)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), "Loading\u2026"] });
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Sources & coverage", desc: "Every official source the Updates page reads: what it covers, whether it is read automatically or must be checked by hand, and when it was last checked successfully." }), (0, jsx_runtime_1.jsx)(SourceAlerts, { alerts: ov.alerts, unavailable: ov.unavailable }), job && job.status !== 'completed' && (0, jsx_runtime_1.jsx)("div", { style: { marginBottom: 12 }, children: (0, jsx_runtime_1.jsx)(ui_1.JobPanel, { job: job }) }), (0, jsx_runtime_1.jsx)(ui_1.Tabs, { value: tab, onChange: setTab, tabs: [{ key: 'coverage', label: 'Coverage' }, { key: 'sources', label: `Channels (${ov.sources.length})` }, { key: 'entities', label: `Our entities (${ov.entities.length})` }, { key: 'team', label: 'Team' }, { key: 'rules', label: 'Priority rules' }, { key: 'watch', label: `Watchlists (${ov.watchlists.length})` }, { key: 'settings', label: 'Settings' }] }), (0, jsx_runtime_1.jsxs)("div", { style: { marginTop: 12 }, children: [tab === 'coverage' && (0, auth_1.roleAtLeast)(auth.user, 'Admin') && (0, jsx_runtime_1.jsx)(AddSource, { onAdded: load }), tab === 'coverage' && cov && (0, jsx_runtime_1.jsx)(Coverage, { cov: cov, onRemoveLink: async (id) => { try {
                            await api_1.api.del(`/news/custom/${id}`);
                            load();
                            toast('Link removed', 'ok');
                        }
                        catch (e) {
                            toast(e.message, 'bad');
                        } }, onCheck: async (ids) => { for (const id of [...new Set(ids)]) {
                            try {
                                const j = await api_1.api.post(`/news/sources/${id}/refresh`);
                                setJob(j);
                            }
                            catch (e) {
                                toast(e.message, 'bad');
                            }
                        } } }), tab === 'watch' && (0, jsx_runtime_1.jsx)(WatchlistEditor, { ov: ov, onSaved: load }), tab === 'sources' && (0, jsx_runtime_1.jsx)("div", { className: "col", style: { gap: 12 }, children: ov.sources.map((s) => (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [s.name, " ", (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: s.channel_status.tone, children: s.channel_status.kind === 'live' ? 'Live' : s.channel_status.kind === 'unverified' ? 'Not yet verified' : s.channel_status.kind === 'unavailable' ? 'Unavailable' : s.channel_status.kind === 'off' ? 'Off' : s.channel_status.kind === 'manual' ? 'Manual import' : 'Failing' }), " ", (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: s.freshness.tone, children: s.freshness.status })] }), actions: s.channel_kind === 'manual' ? (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "Import files under Regulators News \u2192 Check a regulator" }) : (0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", disabled: !s.enabled, onClick: async () => { try {
                                        setJob(await api_1.api.post(`/news/sources/${s.id}/refresh`));
                                    }
                                    catch (e) {
                                        toast(e.message, 'bad');
                                    } }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.RefreshCw, { size: 14 }), "Check now"] }) }), children: [(0, jsx_runtime_1.jsx)("div", { className: "small", style: { marginBottom: 8 }, children: s.freshness.detail }), (0, jsx_runtime_1.jsxs)("div", { className: "kv-grid", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: "Publisher" }), (0, jsx_runtime_1.jsx)("b", { children: s.publisher })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: "Official address" }), (0, jsx_runtime_1.jsx)("b", { children: (0, jsx_runtime_1.jsx)("a", { href: s.url, target: "_blank", rel: "noreferrer noopener", className: "mono small", children: s.url.replace('https://', '').slice(0, 60) }) })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: "Jurisdiction" }), (0, jsx_runtime_1.jsx)("b", { children: s.jurisdiction })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: "Access method" }), (0, jsx_runtime_1.jsx)("b", { children: s.access })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: "Address checked" }), (0, jsx_runtime_1.jsxs)("b", { children: [(0, api_1.fmtDay)(s.verified), " (", s.verified_how || 'publisher’s own site', ")"] })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: "Status" }), (0, jsx_runtime_1.jsx)("b", { children: s.channel_status.label })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: "Last attempt" }), (0, jsx_runtime_1.jsx)("b", { children: (0, api_1.fmtDate)(s.last_attempt) })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: "Last success" }), (0, jsx_runtime_1.jsx)("b", { children: (0, api_1.fmtDate)(s.last_success) })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: "Latest error" }), (0, jsx_runtime_1.jsx)("b", { className: s.last_error ? 'bad-text' : '', children: s.last_error || '—' })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { children: "Items stored" }), (0, jsx_runtime_1.jsx)("b", { children: s.items })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "small", style: { marginTop: 8 }, children: [(0, jsx_runtime_1.jsx)("b", { children: "Covers:" }), " ", s.covers_labels.join(' · ')] }), (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [s.coverage_note, " Official categories: ", s.official_categories.join(', '), "."] }), s.last_result?.warnings?.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: s.last_result.warnings.join(' · ') }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginTop: 8 }, children: [(0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: s.enabled, onChange: async (e) => { await api_1.api.put(`/news/sources/${s.id}`, { enabled: e.target.checked }); load(); } }), "Enabled"] }), (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "Refresh every" }), (0, jsx_runtime_1.jsx)("select", { className: "input sm", value: s.interval_minutes, onChange: async (e) => { try {
                                                await api_1.api.put(`/news/sources/${s.id}`, { interval_minutes: Number(e.target.value) });
                                                load();
                                            }
                                            catch (er) {
                                                toast(er.message, 'bad');
                                            } }, children: [15, 30, 60, 120, 360, 720, 1440].map(m => (0, jsx_runtime_1.jsx)("option", { value: m, children: m < 60 ? `${m} min` : `${m / 60} h` }, m)) })] })] }, s.id)) }), tab === 'entities' && (0, jsx_runtime_1.jsx)(EntitiesEditor, { ov: ov, onSaved: load }), tab === 'team' && (0, jsx_runtime_1.jsx)(TeamEditor, { ov: ov, onSaved: load }), tab === 'rules' && (0, jsx_runtime_1.jsx)(RulesEditor, { ov: ov, onSaved: load }), tab === 'settings' && (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Regulatory news settings", children: [(0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: ov.settings.enabled, onChange: async (e) => { await api_1.api.put('/news/settings', { enabled: e.target.checked }); load(); } }), "Regulatory news switched on"] }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: ov.settings.auto_refresh, onChange: async (e) => { await api_1.api.put('/news/settings', { auto_refresh: e.target.checked }); load(); } }), "Check due sources automatically while the application is open (never in offline mode)"] }), (0, jsx_runtime_1.jsx)("div", { className: "small muted", style: { marginTop: 8 }, children: "Requests go only to the approved official hosts listed above, with timeouts, retries with back-off and a pause between pages. The first import is marked historical and does not notify anyone." })] })] })] });
}
function EntitiesEditor({ ov, onSaved }) {
    const toast = (0, ui_1.useToast)();
    const blank = { name: '', regulator: '', licence_type: '', jurisdiction: '', services: '', client_types: '' };
    const [rows, setRows] = (0, react_1.useState)(ov.entities.length ? ov.entities : []);
    const regs = ov.authorities.filter((a) => a.key !== 'ofac');
    const known = (r) => regs.some((a) => a.short === r);
    const upd = (i, patch) => setRows(rows.map((x, j) => j === i ? { ...x, ...patch } : x));
    const save = async () => { try {
        await api_1.api.put('/news/entities', { entities: rows });
        toast('Entities saved — suggestions updated', 'ok');
        onSaved();
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Our licensed entities", actions: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => setRows([...rows, { ...blank }]), children: "Add entity" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm primary", onClick: save, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Save, { size: 14 }), "Save"] })] }), children: [(0, jsx_runtime_1.jsx)("div", { className: "small muted", style: { marginBottom: 8 }, children: "Enter your group\u2019s licensed entities exactly as licensed. Nothing is pre-filled. Choose the regulator from the list so publications are matched reliably; services and client types (comma-separated, e.g. \u201CCFDs, forex\u201D / \u201Cretail, professional\u201D) sharpen the suggestions. Applicability stays unconfirmed until a reviewer decides." }), rows.length === 0 ? (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: "No entities yet." }) : (0, jsx_runtime_1.jsx)("div", { className: "table-wrap", children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", style: { minWidth: 1100 }, children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Legal name" }), (0, jsx_runtime_1.jsx)("th", { children: "Regulator" }), (0, jsx_runtime_1.jsx)("th", { children: "Licence type" }), (0, jsx_runtime_1.jsx)("th", { children: "Jurisdiction" }), (0, jsx_runtime_1.jsx)("th", { children: "Services" }), (0, jsx_runtime_1.jsx)("th", { children: "Client types" }), (0, jsx_runtime_1.jsx)("th", {})] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: rows.map((r, i) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("input", { className: "input sm", value: r.name || '', onChange: e => upd(i, { name: e.target.value }) }) }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsxs)("select", { className: "input sm", value: known(r.regulator) ? r.regulator : r.regulator ? '__other' : '', onChange: e => {
                                                    const v = e.target.value;
                                                    const a = regs.find((x) => x.short === v);
                                                    upd(i, v === '__other' ? { regulator: r.regulator && !known(r.regulator) ? r.regulator : ' ' } : { regulator: v, jurisdiction: a ? a.jurisdiction : r.jurisdiction });
                                                }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Choose\u2026" }), regs.map((a) => (0, jsx_runtime_1.jsxs)("option", { value: a.short, children: [a.short, " \u2014 ", a.jurisdiction] }, a.key)), (0, jsx_runtime_1.jsx)("option", { value: "__other", children: "Other (type)\u2026" })] }), r.regulator && !known(r.regulator) && (0, jsx_runtime_1.jsx)("input", { className: "input sm", style: { marginTop: 4 }, placeholder: "Regulator name", value: r.regulator.trim(), onChange: e => upd(i, { regulator: e.target.value || ' ' }) })] }), ['licence_type', 'jurisdiction', 'services', 'client_types'].map(k => (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("input", { className: "input sm", value: r[k] || '', onChange: e => upd(i, { [k]: e.target.value }) }) }, k)), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("button", { className: "btn ghost icon sm", "aria-label": "Remove", onClick: () => setRows(rows.filter((_, j) => j !== i)), children: (0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 14 }) }) })] }, i)) })] }) })] });
}
function TeamEditor({ ov, onSaved }) {
    const toast = (0, ui_1.useToast)();
    const [rows, setRows] = (0, react_1.useState)(ov.team.filter((m) => !m.from_supervisors && !m.current_user));
    const save = async () => { try {
        await api_1.api.put('/news/team', { members: rows });
        toast('Team saved', 'ok');
        onSaved();
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Team", actions: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => setRows([...rows, { name: '', role: 'analyst' }]), children: "Add member" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm primary", onClick: save, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Save, { size: 14 }), "Save"] })] }), children: [(0, jsx_runtime_1.jsxs)("div", { className: "small muted", style: { marginBottom: 8 }, children: ["People who can own inbox items. You (", (0, jsx_runtime_1.jsx)("b", { children: ov.me }), ") are always included. Reviewers who approve closures are the supervisors set up under Security \u2014 they sign with their own PIN."] }), (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Name" }), (0, jsx_runtime_1.jsx)("th", { children: "Role" }), (0, jsx_runtime_1.jsx)("th", {})] }) }), (0, jsx_runtime_1.jsxs)("tbody", { children: [ov.team.filter((m) => m.current_user || m.from_supervisors).map((m) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: m.name }), (0, jsx_runtime_1.jsx)("td", { children: m.current_user ? 'analyst (you)' : 'reviewer (supervisor)' }), (0, jsx_runtime_1.jsx)("td", {})] }, m.name)), rows.map((r, i) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("input", { className: "input sm", value: r.name, onChange: e => setRows(rows.map((x, j) => j === i ? { ...x, name: e.target.value } : x)) }) }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsxs)("select", { className: "input sm", value: r.role, onChange: e => setRows(rows.map((x, j) => j === i ? { ...x, role: e.target.value } : x)), children: [(0, jsx_runtime_1.jsx)("option", { children: "analyst" }), (0, jsx_runtime_1.jsx)("option", { children: "reviewer" }), (0, jsx_runtime_1.jsx)("option", { children: "administrator" })] }) }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("button", { className: "btn ghost icon sm", "aria-label": "Remove", onClick: () => setRows(rows.filter((_, j) => j !== i)), children: (0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 14 }) }) })] }, i))] })] })] });
}
function channelName(ch, short) {
    return ch.name.startsWith(short + ' — ') ? ch.name.slice(short.length + 3) : ch.name;
}
function ImportBox({ authority, short, drop, manual, onDone }) {
    const toast = (0, ui_1.useToast)();
    const [open, setOpen] = (0, react_1.useState)(false);
    const [file, setFile] = (0, react_1.useState)(null);
    const [meta, setMeta] = (0, react_1.useState)({ url: '', title: '', published: '', mode: 'auto' });
    const [busy, setBusy] = (0, react_1.useState)(false);
    const folder = drop?.folders?.[authority];
    const submit = async () => {
        if (!file)
            return toast('Choose a file first', 'bad');
        const fd = new FormData();
        fd.append('file', file);
        fd.append('authority', authority);
        Object.entries(meta).forEach(([k, v]) => fd.append(k, String(v ?? '')));
        setBusy(true);
        try {
            const r = await api_1.api.post('/news/import', fd);
            toast(`${r.file}: ${r.shape} — ${r.new} new, ${r.historical} historical, ${r.amended} amended, ${r.unchanged} unchanged`, 'ok');
            setFile(null);
            setMeta({ url: '', title: '', published: '', mode: 'auto' });
            onDone();
        }
        catch (e) {
            toast(e.message, 'bad');
        }
        finally {
            setBusy(false);
        }
    };
    return (0, jsx_runtime_1.jsxs)("div", { className: "import-box", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", style: { gap: 8 }, children: [(0, jsx_runtime_1.jsxs)("b", { className: "small", children: ["Add publications you found on the ", short, " website"] }), (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: manual?.items ? `${manual.items} imported so far${manual.last_import ? ', last ' + (0, api_1.fmtDate)(manual.last_import) : ''}` : 'Nothing imported yet' }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => setOpen(!open), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileUp, { size: 14 }), open ? 'Close' : 'Import a saved page, PDF or email'] }), folder && (0, jsx_runtime_1.jsxs)("button", { className: "btn sm ghost", title: folder, onClick: async () => { try {
                            const r = await api_1.api.post('/news/import/open-folder', { authority });
                            if (!r.opened)
                                toast(`Import folder: ${r.path}`, 'ok');
                        }
                        catch (e) {
                            toast(e.message, 'bad');
                        } }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FolderOpen, { size: 14 }), "Open import folder"] })] }), open && (0, jsx_runtime_1.jsxs)("div", { style: { marginTop: 8 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "small muted", style: { marginBottom: 6 }, children: ["Open the page in your own browser, then save it (", (0, jsx_runtime_1.jsx)("b", { children: "Ctrl+S" }), " \u2014 \u201CWebpage, Single File\u201D or \u201CWebpage, Complete\u201D) or download the PDF. A saved listing page imports every publication on it; a single page, PDF or email (.eml) becomes one publication. The file is kept as evidence. Text inside the file is treated as data and never acted upon."] }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { gap: 8, alignItems: 'flex-end' }, children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "File (.html, .mhtml, .pdf, .eml \u2014 max 25 MB)", children: (0, jsx_runtime_1.jsx)("input", { type: "file", accept: ".html,.htm,.mhtml,.mht,.pdf,.eml", onChange: e => setFile(e.target.files?.[0] || null), "aria-label": "File to import" }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Official link (optional)", children: (0, jsx_runtime_1.jsx)("input", { className: "input sm", placeholder: "https://\u2026", value: meta.url, onChange: e => setMeta({ ...meta, url: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Title (optional)", children: (0, jsx_runtime_1.jsx)("input", { className: "input sm", value: meta.title, onChange: e => setMeta({ ...meta, title: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Publication date (optional)", children: (0, jsx_runtime_1.jsx)("input", { className: "input sm", type: "date", value: meta.published, onChange: e => setMeta({ ...meta, published: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Treat as", children: (0, jsx_runtime_1.jsxs)("select", { className: "input sm", value: meta.mode, onChange: e => setMeta({ ...meta, mode: e.target.value }), children: [(0, jsx_runtime_1.jsx)("option", { value: "auto", children: "Automatic (first listing = historical)" }), (0, jsx_runtime_1.jsx)("option", { value: "new", children: "New \u2014 notify the team" }), (0, jsx_runtime_1.jsx)("option", { value: "historical", children: "Historical background" })] }) }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm primary", onClick: submit, disabled: busy || !file, children: [busy ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : (0, jsx_runtime_1.jsx)(lucide_react_1.FileUp, { size: 14 }), "Import"] })] }), folder && (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", style: { marginTop: 6 }, children: ["Or save files straight into ", (0, jsx_runtime_1.jsx)("code", { children: folder }), " \u2014 they are imported within a minute and moved to ", (0, jsx_runtime_1.jsx)("code", { children: "_imported" }), " (unreadable files go to ", (0, jsx_runtime_1.jsx)("code", { children: "_failed" }), " with the reason).", drop?.last_scan ? ` Last folder import: ${(0, api_1.fmtDate)(drop.last_scan.at)} — ${drop.last_scan.imported} imported, ${drop.last_scan.failed} failed.` : ''] })] })] });
}
// Add an official source without any code: a feed read automatically, or a page a person checks by hand.
function AddSource({ onAdded }) {
    const toast = (0, ui_1.useToast)();
    const [open, setOpen] = (0, react_1.useState)(false);
    const [v, setV] = (0, react_1.useState)(null);
    const [f, setF] = (0, react_1.useState)({ kind: 'feed', authority: '', url: '', name: '', doc_type: 'Announcement', na: { name: '', short: '', jurisdiction: '' } });
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [res, setRes] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => { if (open && !v)
        api_1.api.get('/news/custom').then(setV).catch(() => { }); }, [open, v]);
    const isNew = f.authority === '__new';
    const submit = async () => {
        setBusy(true);
        setRes(null);
        try {
            const r = await api_1.api.post('/news/custom', { kind: f.kind, url: f.url, name: f.name, doc_type: f.doc_type, ...(isNew ? { new_authority: f.na } : { authority: f.authority }) });
            setRes(r);
            onAdded();
            setV(null);
            toast(f.kind === 'link' ? 'Added as a page to check by hand' : r.test?.ok ? 'Feed added and read successfully' : 'Feed added — the first check failed (see below)', r.test && !r.test.ok ? 'bad' : 'ok');
        }
        catch (e) {
            toast(e.message, 'bad');
        }
        finally {
            setBusy(false);
        }
    };
    if (!open)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginBottom: 12 }, children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: () => setOpen(true), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Link2, { size: 15 }), "Add a source"] }), (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "Add any regulator or sanctions authority: its official RSS/Atom feed, or a page your team checks by hand." })] });
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Add a source", style: { marginBottom: 12 }, actions: (0, jsx_runtime_1.jsx)("button", { className: "btn sm ghost", onClick: () => setOpen(false), children: "Close" }), children: [(0, jsx_runtime_1.jsxs)("div", { className: "grid g2", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "What kind of source?", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: f.kind, onChange: e => setF({ ...f, kind: e.target.value }), children: [(0, jsx_runtime_1.jsx)("option", { value: "feed", children: "Official feed (RSS / Atom) \u2014 read automatically" }), (0, jsx_runtime_1.jsx)("option", { value: "link", children: "Official page \u2014 checked by a person" })] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Authority", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: f.authority, onChange: e => setF({ ...f, authority: e.target.value }), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Choose\u2026" }), (0, jsx_runtime_1.jsx)("option", { value: "__new", children: "A new authority\u2026" }), (v?.all_authorities || []).map((a) => (0, jsx_runtime_1.jsxs)("option", { value: a.key, children: [a.short, " \u2014 ", a.jurisdiction] }, a.key))] }) }), isNew && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Authority \u2014 full name", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.na.name, onChange: e => setF({ ...f, na: { ...f.na, name: e.target.value } }), placeholder: "e.g. Dubai Financial Services Authority" }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Short name and jurisdiction", children: (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)("input", { className: "input", style: { maxWidth: 140 }, value: f.na.short, onChange: e => setF({ ...f, na: { ...f.na, short: e.target.value } }), placeholder: "DFSA" }), (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.na.jurisdiction, onChange: e => setF({ ...f, na: { ...f.na, jurisdiction: e.target.value } }), placeholder: "United Arab Emirates (DIFC)" })] }) })] }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Official address (https://\u2026)", hint: f.kind === 'feed' ? 'The feed address from the authority’s own website (often labelled RSS).' : 'The official page your team should open and check.', children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.url, onChange: e => setF({ ...f, url: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Name shown in the app", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.name, onChange: e => setF({ ...f, name: e.target.value }), placeholder: "e.g. DFSA \u2014 Enforcement" }) }), f.kind === 'feed' && (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Usual type of publication", hint: "Used when an item\u2019s title does not say.", children: (0, jsx_runtime_1.jsx)("select", { className: "input", value: f.doc_type, onChange: e => setF({ ...f, doc_type: e.target.value }), children: (v?.doc_types || ['Announcement']).map((t) => (0, jsx_runtime_1.jsx)("option", { children: t }, t)) }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginTop: 8 }, children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn primary", disabled: busy || !f.url || !f.name || !f.authority, onClick: submit, children: [busy ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : (0, jsx_runtime_1.jsx)(lucide_react_1.Link2, { size: 15 }), f.kind === 'feed' ? 'Add and test the feed' : 'Add the page'] }), (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "Only https addresses. The application obeys the website\u2019s robots.txt and never bypasses access checks." })] }), res?.test && (0, jsx_runtime_1.jsx)("div", { style: { marginTop: 8 }, children: res.test.ok ? (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "ok", title: "Feed read successfully:", children: [res.test.result.historical + res.test.result.new, " item(s) imported. The first import is labelled historical; new items appear in Updates from now on."] })
                    : (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", title: "The feed was added, but the first check failed:", children: res.test.error }) })] });
}
function Coverage({ cov: all, onCheck, onRemoveLink }) {
    const [open, setOpen] = (0, react_1.useState)(null);
    const [jur, setJur] = (0, react_1.useState)('');
    const cov = all.filter(a => !jur || a.jurisdiction === jur);
    const tone = (o) => o.startsWith('Covered') ? 'ok' : o.startsWith('Partly') ? 'warn' : o.startsWith('Unavailable') ? 'bad' : 'info';
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Coverage by authority", pad: false, actions: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("select", { className: "input sm", value: jur, onChange: e => setJur(e.target.value), "aria-label": "Jurisdiction", children: [(0, jsx_runtime_1.jsxs)("option", { value: "", children: ["All jurisdictions (", all.length, " authorities)"] }), Array.from(new Set(all.map(a => a.jurisdiction))).sort().map(j => (0, jsx_runtime_1.jsx)("option", { children: j }, j))] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => onCheck(cov.flatMap(a => a.channels.filter((c) => c.enabled).map((c) => c.id))), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.RefreshCw, { size: 14 }), "Check all now"] })] }), children: [(0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Authority" }), (0, jsx_runtime_1.jsx)("th", { children: "Jurisdiction" }), (0, jsx_runtime_1.jsx)("th", { children: "Publication types covered" }), (0, jsx_runtime_1.jsx)("th", { children: "Channels" }), (0, jsx_runtime_1.jsx)("th", { children: "Last successful check" }), (0, jsx_runtime_1.jsx)("th", { children: "Status" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: cov.map(a => (0, jsx_runtime_1.jsxs)(react_1.default.Fragment, { children: [(0, jsx_runtime_1.jsxs)("tr", { className: "clickable", onClick: () => setOpen(open === a.key ? null : a.key), children: [(0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)("b", { children: a.short }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: a.name })] }), (0, jsx_runtime_1.jsx)("td", { children: a.jurisdiction }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: a.doc_types.join(', ') || '—' }), (0, jsx_runtime_1.jsxs)("td", { className: "small", children: [a.channels.filter((c) => c.status.kind === 'live').length, " live / ", a.channels.length, " integrated", a.manual.length ? ` · ${a.manual.length} manual` : '', a.manual_import?.[0]?.items ? ` · ${a.manual_import[0].items} imported` : ''] }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: a.last_success ? (0, api_1.fmtDate)(a.last_success) : (0, jsx_runtime_1.jsx)("span", { className: "muted", children: "Never" }) }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: tone(a.overall), children: a.overall }) })] }), open === a.key && (0, jsx_runtime_1.jsx)("tr", { children: (0, jsx_runtime_1.jsxs)("td", { colSpan: 6, style: { background: 'var(--surface-2)' }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "small", style: { marginBottom: 6 }, children: [(0, jsx_runtime_1.jsx)("b", { children: "Remit:" }), " ", a.remit, " ", (0, jsx_runtime_1.jsx)("a", { href: a.website, target: "_blank", rel: "noreferrer noopener", children: a.website.replace('https://', '') })] }), (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Channel" }), (0, jsx_runtime_1.jsx)("th", { children: "Access" }), (0, jsx_runtime_1.jsx)("th", { children: "Covers" }), (0, jsx_runtime_1.jsx)("th", { children: "Status" }), (0, jsx_runtime_1.jsx)("th", { children: "Last success" }), (0, jsx_runtime_1.jsx)("th", { children: "Items" })] }) }), (0, jsx_runtime_1.jsxs)("tbody", { children: [a.channels.map((c) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)("a", { href: c.url, target: "_blank", rel: "noreferrer noopener", children: channelName(c, a.short) }), (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [c.shared ? `shared channel (${c.publisher}) · ` : '', "address from ", c.verified_how] })] }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: c.access }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: c.covers.join(', ') }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: c.status.tone, children: c.status.label }), c.last_error && (0, jsx_runtime_1.jsx)("div", { className: "tiny bad-text", children: c.last_error })] }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: c.last_success ? (0, api_1.fmtDate)(c.last_success) : '—' }), (0, jsx_runtime_1.jsx)("td", { children: c.items })] }, c.id)), a.manual.map((m) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("a", { href: m.url, target: "_blank", rel: "noreferrer noopener", children: m.name }) }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: "Official page \u2014 checked by a person" }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: m.custom_id ? 'As named' : 'Licence status' }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "", children: m.label }), m.custom_id && onRemoveLink && (0, jsx_runtime_1.jsxs)("button", { className: "btn sm ghost", onClick: () => onRemoveLink(m.custom_id), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 12 }), "Remove"] })] }), (0, jsx_runtime_1.jsx)("td", { children: "\u2014" }), (0, jsx_runtime_1.jsx)("td", { children: "\u2014" })] }, m.url)), (a.manual_import || []).map((m) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsxs)("td", { children: ["Manual import", (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: ["folder: ", m.folder] })] }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: "Saved page, PDF or email imported by a person" }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: "Any publication type" }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "info", children: m.last_import ? `Last import ${(0, api_1.fmtDate)(m.last_import)}` : 'Nothing imported yet' }) }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: m.last_import ? (0, api_1.fmtDate)(m.last_import) : '—' }), (0, jsx_runtime_1.jsx)("td", { children: m.items })] }, m.id))] })] }), (0, jsx_runtime_1.jsx)("div", { className: "row", style: { marginTop: 6 }, children: (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => onCheck(a.channels.filter((c) => c.enabled).map((c) => c.id)), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.RefreshCw, { size: 14 }), "Check ", a.short, " now"] }) })] }) })] }, a.key)) })] }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", style: { padding: '8px 12px' }, children: "\u201CLive\u201D means the application itself read the channel successfully on this computer. \u201CNot yet verified\u201D channels have never been read here. \u201CUnavailable\u201D channels are refused by the publisher (for example its robots.txt) \u2014 check those manually. Manual registers are links only and are never shown as integrated." })] });
}
function Chips({ options, value, onChange, labels }) {
    return (0, jsx_runtime_1.jsx)("div", { className: "chip-select", children: options.map(o => (0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, ui_1.cx)('chip', value.includes(o) && 'on'), onClick: () => onChange(value.includes(o) ? value.filter(x => x !== o) : [...value, o]), children: labels?.[o] || o }, o)) });
}
function RulesEditor({ ov, onSaved }) {
    const toast = (0, ui_1.useToast)();
    const [rules, setRules] = (0, react_1.useState)(ov.rules);
    const [open, setOpen] = (0, react_1.useState)(null);
    const upd = (i, patch) => setRules(rules.map((r, j) => j === i ? { ...r, ...patch } : r));
    const move = (i, d) => { const r = [...rules]; const [x] = r.splice(i, 1); r.splice(i + d, 0, x); setRules(r); setOpen(null); };
    const save = async () => { try {
        await api_1.api.put('/news/rules', { rules });
        const a = await api_1.api.post('/news/rules/apply');
        toast(`Rules saved and applied to ${a.items} open item(s)`, 'ok');
        onSaved();
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    const describe = (r) => [r.doc_types && `type: ${r.doc_types.join('/')}`, r.categories && `OFAC: ${r.categories.map((c) => ov.categories[c]).join('/')}`,
        r.tags && `topic: ${r.tags.join('/')}`, r.authorities && `authority: ${r.authorities.join('/')}`, r.entity_match && 'matches one of our entities',
        r.entity_named && 'names one of our entities', r.watchlist && 'watchlist hit'].filter(Boolean).join(' · ') || 'everything else';
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Priority rules \u2014 first match wins", actions: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: async () => { setRules(await api_1.api.post('/news/rules/reset')); toast('Default rules restored (not yet applied)', 'ok'); }, children: "Reset to defaults" }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => { setRules([...rules, { priority: 'Medium', reason: '', doc_types: [] }]); setOpen(rules.length); }, children: "Add rule" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm primary", onClick: save, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Save, { size: 14 }), "Save and apply"] })] }), children: [(0, jsx_runtime_1.jsxs)("div", { className: "small muted", style: { marginBottom: 8 }, children: [ov.priorities.map((p) => `${p} = ${ov.priority_meaning[p]}`).join(' · '), ". The matching rule and its reason are shown on every item. A reviewer override with a reason always wins."] }), (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "#" }), (0, jsx_runtime_1.jsx)("th", { children: "Priority" }), (0, jsx_runtime_1.jsx)("th", { children: "When" }), (0, jsx_runtime_1.jsx)("th", { children: "Reason shown to analysts" }), (0, jsx_runtime_1.jsx)("th", {})] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: rules.map((r, i) => (0, jsx_runtime_1.jsxs)(react_1.default.Fragment, { children: [(0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: i + 1 }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: PRIO_TONE[r.priority], children: r.priority }) }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: describe(r) }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: r.reason || (0, jsx_runtime_1.jsx)("span", { className: "bad-text", children: "reason required" }) }), (0, jsx_runtime_1.jsxs)("td", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)("button", { className: "btn ghost sm", disabled: i === 0, onClick: () => move(i, -1), "aria-label": "Move up", children: "\u2191" }), (0, jsx_runtime_1.jsx)("button", { className: "btn ghost sm", disabled: i === rules.length - 1, onClick: () => move(i, 1), "aria-label": "Move down", children: "\u2193" }), (0, jsx_runtime_1.jsx)("button", { className: "btn ghost sm", onClick: () => setOpen(open === i ? null : i), children: "Edit" }), (0, jsx_runtime_1.jsx)("button", { className: "btn ghost icon sm", "aria-label": "Delete rule", onClick: () => setRules(rules.filter((_, j) => j !== i)), children: (0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 14 }) })] })] }), open === i && (0, jsx_runtime_1.jsx)("tr", { children: (0, jsx_runtime_1.jsx)("td", { colSpan: 5, style: { background: 'var(--surface-2)' }, children: (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Priority", children: (0, jsx_runtime_1.jsx)("select", { className: "input sm", value: r.priority, onChange: e => upd(i, { priority: e.target.value }), children: ov.priorities.map((p) => (0, jsx_runtime_1.jsx)("option", { children: p }, p)) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Document types (any)", children: (0, jsx_runtime_1.jsx)(Chips, { options: ov.doc_types, value: r.doc_types || [], onChange: v => upd(i, { doc_types: v }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "OFAC categories (any)", children: (0, jsx_runtime_1.jsx)(Chips, { options: ov.category_keys, value: r.categories || [], onChange: v => upd(i, { categories: v }), labels: ov.categories }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Topics (any)", children: (0, jsx_runtime_1.jsx)(Chips, { options: ov.tags, value: r.tags || [], onChange: v => upd(i, { tags: v }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Authorities (any)", children: (0, jsx_runtime_1.jsx)(Chips, { options: ov.authorities.map((a) => a.key), value: r.authorities || [], onChange: v => upd(i, { authorities: v }), labels: Object.fromEntries(ov.authorities.map((a) => [a.key, a.short])) }) }), (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: !!r.entity_match, onChange: e => upd(i, { entity_match: e.target.checked }) }), "Possibly affects one of our entities"] }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: !!r.entity_named, onChange: e => upd(i, { entity_named: e.target.checked }) }), "Names one of our entities"] }), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: !!r.watchlist, onChange: e => upd(i, { watchlist: e.target.checked }) }), "Watchlist hit"] })] }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Reason", required: true, children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: r.reason || '', onChange: e => upd(i, { reason: e.target.value }) }) })] }) }) })] }, i)) })] })] });
}
function WatchlistEditor({ ov, onSaved }) {
    const toast = (0, ui_1.useToast)();
    const [rows, setRows] = (0, react_1.useState)(ov.watchlists.map((w) => ({ ...w, termsText: w.terms.join(', ') })));
    const save = async () => {
        try {
            await api_1.api.put('/news/watchlists', { watchlists: rows.map(r => ({ name: r.name, kind: r.kind, terms: (r.termsText || '').split(',').map((t) => t.trim()).filter(Boolean) })) });
            toast('Watchlists saved and applied', 'ok');
            onSaved();
        }
        catch (e) {
            toast(e.message, 'bad');
        }
    };
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Watchlists \u2014 named firms and enforcement themes", actions: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => setRows([...rows, { name: '', kind: 'firm', termsText: '' }]), children: "Add watchlist" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm primary", onClick: save, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Save, { size: 14 }), "Save"] })] }), children: [(0, jsx_runtime_1.jsx)("div", { className: "small muted", style: { marginBottom: 8 }, children: "Items whose title or text contains a term get a \u2605 badge and can raise priority through the rules (e.g. enforcement against a competitor, or themes such as \u201Cnegative balance\u201D or \u201Caffiliates\u201D). Whole-word, case-insensitive matching." }), rows.length === 0 ? (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: "No watchlists yet." }) : (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Name" }), (0, jsx_runtime_1.jsx)("th", { children: "Kind" }), (0, jsx_runtime_1.jsx)("th", { children: "Terms (comma-separated)" }), (0, jsx_runtime_1.jsx)("th", {})] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: rows.map((r, i) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("input", { className: "input sm", value: r.name, onChange: e => setRows(rows.map((x, j) => j === i ? { ...x, name: e.target.value } : x)) }) }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsxs)("select", { className: "input sm", value: r.kind, onChange: e => setRows(rows.map((x, j) => j === i ? { ...x, kind: e.target.value } : x)), children: [(0, jsx_runtime_1.jsx)("option", { value: "firm", children: "Named firm" }), (0, jsx_runtime_1.jsx)("option", { value: "theme", children: "Enforcement theme" })] }) }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("input", { className: "input sm", style: { width: '100%' }, value: r.termsText, onChange: e => setRows(rows.map((x, j) => j === i ? { ...x, termsText: e.target.value } : x)), placeholder: "e.g. Example Broker Ltd, Example Broker" }) }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("button", { className: "btn ghost icon sm", "aria-label": "Remove", onClick: () => setRows(rows.filter((_, j) => j !== i)), children: (0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 14 }) }) })] }, i)) })] })] });
}

},
"pages/Operations":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Bulk = Bulk;
exports.Monitoring = Monitoring;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const App_1 = require("App");
const ui_1 = require("ui");
const disclosure_1 = require("disclosure");
function Bulk() {
    const [job, setJob] = (0, react_1.useState)(null);
    const [info, setInfo] = (0, react_1.useState)(null);
    const ref = (0, react_1.useRef)(null);
    const toast = (0, ui_1.useToast)();
    const disclose = (0, disclosure_1.useDisclose)();
    const run = async (f) => {
        const did = await disclose('bulk', null, {});
        if (!did)
            return;
        const fd = new FormData();
        fd.append('file', f);
        fd.append('disclosure_id', did);
        try {
            const j = await api_1.api.post('/bulk', fd);
            setInfo(j);
            setJob(j);
            await (0, api_1.waitJob)(j.id, setJob);
        }
        catch (e) {
            toast(e.message, 'bad');
        }
    };
    const results = job?.result?.results || [];
    const cols = [
        { key: 'row', label: 'Row', sort: r => r.row }, { key: 'name', label: 'Name', render: r => (0, jsx_runtime_1.jsx)("b", { children: r.name }) }, { key: 'type', label: 'Type' },
        { key: 'status', label: 'Status', render: r => (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: r.status === 'Complete' ? 'ok' : /Duplicate/.test(r.status) ? '' : 'bad', children: r.status }) },
        { key: 'hits', label: 'Potential matches', render: r => r.hits?.length ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "warn", children: r.hits.length }) : (0, jsx_runtime_1.jsx)("span", { className: "muted", children: "0" }), sort: r => r.hits?.length || 0 },
        { key: 'detail', label: 'Detail', render: r => (0, jsx_runtime_1.jsxs)("div", { className: "tiny", children: [(r.hits || []).slice(0, 3).map((h) => (0, jsx_runtime_1.jsxs)("div", { children: [h.source, " ", h.uid, ": ", h.name, " (", h.similarity.toFixed(2), ")"] }, h.source + h.uid)), r.sources && Object.entries(r.sources).filter(([, v]) => !String(v).startsWith('Completed')).map(([k]) => (0, jsx_runtime_1.jsxs)("div", { className: "muted", children: [k, " not completed"] }, k))] }) },
    ];
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Bulk sanctions screening", desc: "Authorised batch name screening against the cached official lists (OFAC, UN, UK, EU). CSV or Excel, up to 2,000 rows.", actions: job?.status === 'completed' && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: () => (0, api_1.download)(`/bulk/${job.id}/export?format=csv`), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Download, { size: 15 }), "CSV"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: () => (0, api_1.download)(`/bulk/${job.id}/export?format=xlsx`), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Download, { size: 15 }), "Excel"] })] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "grid g2", style: { marginBottom: 14 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "dropzone", onClick: () => ref.current?.click(), role: "button", tabIndex: 0, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileUp, { size: 26 }), (0, jsx_runtime_1.jsx)("div", { children: (0, jsx_runtime_1.jsx)("b", { children: "Choose a CSV or XLSX file" }) }), (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: "Columns: name (required), type, dob, nationality, residence, aliases, registration, lei, reference" }), (0, jsx_runtime_1.jsx)("input", { ref: ref, type: "file", hidden: true, accept: ".csv,.xlsx", onChange: e => { const f = e.target.files?.[0]; if (f)
                                    run(f); e.target.value = ''; } })] }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "How bulk results should be read", children: (0, jsx_runtime_1.jsxs)("ul", { className: "list-plain small", children: [(0, jsx_runtime_1.jsx)("li", { children: "Sanctions lists only \u2014 no PEP, adverse media or PDF analysis in bulk mode." }), (0, jsx_runtime_1.jsx)("li", { children: "Only identical screening rows share a result. Different aliases and customer references are checked separately." }), (0, jsx_runtime_1.jsxs)("li", { children: ["Rows with incomplete list coverage are flagged. A row with zero hits is ", (0, jsx_runtime_1.jsx)("b", { children: "not" }), " cleared."] }), (0, jsx_runtime_1.jsx)("li", { children: "Open individual investigations for any row requiring review." })] }) })] }), info?.invalid?.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", title: `${info.invalid.length} invalid row(s) skipped:`, children: info.invalid.map((r) => `row ${r.row}: ${r.error}`).join('; ') }), job && (0, jsx_runtime_1.jsx)("div", { style: { margin: '12px 0' }, children: (0, jsx_runtime_1.jsx)(ui_1.JobPanel, { job: job, onCancel: () => api_1.api.post(`/jobs/${job.id}/cancel`) }) }), results.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Card, { pad: false, children: (0, jsx_runtime_1.jsx)(ui_1.DataTable, { rows: results.map(r => ({ id: r.row, ...r })), cols: cols }) }), !job && (0, jsx_runtime_1.jsx)(ui_1.Card, { children: (0, jsx_runtime_1.jsx)(ui_1.Empty, { icon: (0, jsx_runtime_1.jsx)(lucide_react_1.Database, { size: 28 }), title: "No batch run in this session", children: "A fictional sample file is included in the samples folder." }) })] });
}
function Monitoring() {
    const [m, setM] = (0, react_1.useState)(null);
    const [job, setJob] = (0, react_1.useState)(null);
    const { meta, reloadMeta, setActiveCase } = (0, App_1.useApp)();
    const toast = (0, ui_1.useToast)();
    const load = () => api_1.api.get('/monitoring').then(setM);
    (0, react_1.useEffect)(() => { load(); }, []);
    if (!m)
        return null;
    const run = async (ids) => { try {
        const j = await api_1.api.post('/monitoring/run', { case_ids: ids });
        setJob(j);
        await (0, api_1.waitJob)(j.id, setJob);
        load();
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Ongoing monitoring", desc: "Scheduled rescreening of cases against official sanctions lists, with differences recorded per case.", actions: (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: () => run(), disabled: !m.due.length, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.PlayCircle, { size: 16 }), "Rescreen ", m.due.length, " due case(s) now"] }) }), (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "info", title: "When monitoring runs:", children: ["(1) on demand with the button above, (2) at every application start if enabled, (3) daily in the background via Windows Task Scheduler \u2014 even when the app is closed \u2014 if scheduled below. Start-up status: ", m.on_start ? 'due cases are rescreened automatically each time the application starts' : 'manual only', ".", (0, jsx_runtime_1.jsx)("button", { className: "btn sm", style: { marginLeft: 8 }, onClick: async () => { await api_1.api.put('/settings', { monitoring_on_start: !m.on_start }); reloadMeta(); load(); toast('Setting saved', 'ok'); }, children: m.on_start ? 'Disable start-up rescreen' : 'Enable start-up rescreen' })] }), job && (0, jsx_runtime_1.jsx)("div", { style: { margin: '12px 0' }, children: (0, jsx_runtime_1.jsx)(ui_1.JobPanel, { job: job }) }), job?.result?.alerts?.length > 0 && (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Changes detected", style: { margin: '12px 0' }, children: job.result.alerts.map((a) => (0, jsx_runtime_1.jsxs)("div", { className: "row small", children: [(0, jsx_runtime_1.jsx)("span", { className: "mono", children: a.ref }), (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "bad", children: [a.new.length, " new"] }), (0, jsx_runtime_1.jsxs)(ui_1.Badge, { children: [a.removed.length, " removed"] }), a.not_comparable.length > 0 && (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "warn", children: ["not comparable: ", a.not_comparable.join(', ')] }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => { setActiveCase(a.case_id); (0, App_1.go)(`sanctions/${a.case_id}`); }, children: "Review" })] }, a.case_id)) }), (0, jsx_runtime_1.jsx)(Schedule, {}), (0, jsx_runtime_1.jsxs)("div", { className: "grid g2", style: { marginTop: 12 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Card, { title: `Due for rescreening (${m.due.length})`, icon: (0, jsx_runtime_1.jsx)(lucide_react_1.Activity, { size: 16 }), pad: false, children: m.due.length === 0 ? (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: "Nothing due" }) : (0, jsx_runtime_1.jsx)("table", { className: "tbl", children: (0, jsx_runtime_1.jsx)("tbody", { children: m.due.map((c) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { className: "mono", children: c.ref }), (0, jsx_runtime_1.jsx)("td", { children: c.name }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "bad", children: (0, api_1.fmtDay)(c.review_due) }) }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => run([c.id]), children: "Rescreen" }) })] }, c.id)) }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Scheduled", pad: false, children: m.scheduled.length === 0 ? (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: "No scheduled reviews" }) : (0, jsx_runtime_1.jsx)("table", { className: "tbl", children: (0, jsx_runtime_1.jsx)("tbody", { children: m.scheduled.map((c) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { className: "mono", children: c.ref }), (0, jsx_runtime_1.jsx)("td", { children: c.name }), (0, jsx_runtime_1.jsx)("td", { children: (0, api_1.fmtDay)(c.review_due) })] }, c.id)) }) }) })] }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Run log", style: { marginTop: 14 }, children: m.log.length === 0 ? (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "No monitoring runs yet." }) : m.log.map((l, i) => (0, jsx_runtime_1.jsxs)("div", { className: "small", children: [(0, api_1.fmtDate)(l.at), " \u2014 ", l.cases, " case(s), ", l.alerts, " with changes", l.incomplete != null ? ` · ${l.incomplete} incomplete` : ''] }, i)) })] });
}
function Schedule() {
    const [st, setSt] = (0, react_1.useState)(null);
    const [time, setTime] = (0, react_1.useState)('07:30');
    const [busy, setBusy] = (0, react_1.useState)(false);
    const toast = (0, ui_1.useToast)();
    (0, react_1.useEffect)(() => { api_1.api.get('/monitoring/schedule').then(setSt); }, []);
    if (!st)
        return null;
    const set = async (enabled) => { setBusy(true); try {
        setSt(await api_1.api.put('/monitoring/schedule', { enabled, time }));
        toast(enabled ? 'Daily monitoring scheduled' : 'Schedule removed', 'ok');
    }
    catch (e) {
        toast(e.message, 'bad');
    }
    finally {
        setBusy(false);
    } };
    return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Background schedule (Windows Task Scheduler)", style: { marginTop: 12 }, children: [!st.supported ? (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: st.message }) : (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: st.enabled ? 'ok' : 'outline', children: st.enabled ? 'Scheduled' : 'Not scheduled' }), st.enabled && (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: ["Next run: ", st.next_run || '—', " \u00B7 Last run: ", st.last_run || '—', " (result ", st.last_result || '—', ")"] }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsx)("input", { className: "input", type: "time", style: { width: 130 }, value: time, onChange: e => setTime(e.target.value), "aria-label": "Daily run time" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", disabled: busy, onClick: () => set(true), children: st.enabled ? 'Update schedule' : 'Schedule daily rescreen' }), st.enabled && (0, jsx_runtime_1.jsx)("button", { className: "btn", disabled: busy, onClick: () => set(false), children: "Remove" })] }), (0, jsx_runtime_1.jsx)("p", { className: "tiny muted", style: { marginBottom: 0 }, children: "The scheduled task rescreens due cases against the official lists without opening a window, records differences and logs the run here. It runs while you are logged on to Windows and the PC is on." })] });
}

},
"pages/QuickSearch":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = QuickSearch;
const jsx_runtime_1 = require("react/jsx-runtime");
// Quick Search inside the application: the same page as AML_Quick_Search.html, shown in a frame.
// The searches open in new tabs from the analyst's own browser (manual search, no automatic screening).
// Each search the analyst opens is recorded in the audit trail.
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const App_1 = require("App");
const ui_1 = require("ui");
function first(v) {
    if (Array.isArray(v))
        return String(v[0] || '');
    return String(v || '').split(/[,;/]/)[0].trim();
}
function QuickSearch() {
    const { cases, activeCase } = (0, App_1.useApp)();
    const toast = (0, ui_1.useToast)();
    const frame = (0, react_1.useRef)(null);
    const [ready, setReady] = (0, react_1.useState)(false);
    const [linked, setLinked] = (0, react_1.useState)(null);
    const [wrong, setWrong] = (0, react_1.useState)(false);
    const [serverVersion, setServerVersion] = (0, react_1.useState)('');
    (0, react_1.useEffect)(() => { if (wrong)
        api_1.api.get('/health').then(h => setServerVersion(h.version || '')).catch(() => setServerVersion('')); }, [wrong]);
    const c = cases.find(x => x.id === activeCase);
    const fill = (0, react_1.useCallback)(() => {
        if (!c || !frame.current?.contentWindow)
            return;
        const p = c.profile || {};
        const company = c.subject_type === 'corporate';
        frame.current.contentWindow.postMessage({
            type: 'aml-qs-prefill', name: p.full_name || '', kind: company ? 'company' : 'individual',
            dob: company ? '' : (p.dob || ''), country: first(company ? p.jurisdiction : (p.residence_country || p.nationalities)),
        }, window.location.origin);
        setLinked(c.id);
    }, [c]);
    (0, react_1.useEffect)(() => {
        const onMsg = async (e) => {
            if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow || !e.data)
                return;
            if (e.data.type === 'aml-qs-ready') {
                setReady(true);
                setLinked(null);
                return;
            }
            if (e.data.type === 'aml-qs-open') {
                try {
                    await api_1.api.post('/quicksearch/opened', { url: e.data.url, label: e.data.label, name: e.data.name, kind: e.data.kind, country: e.data.country, case_id: linked });
                }
                catch (err) {
                    toast('The search opened, but it could not be recorded in the audit trail: ' + err.message, 'bad');
                }
            }
        };
        window.addEventListener('message', onMsg);
        return () => window.removeEventListener('message', onMsg);
    }, [linked, toast]);
    return (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Quick Search (manual)", desc: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["One-click manual searches: 8 search engines, official sanctions lists, OpenSanctions, GLEIF, ICIJ and company registries. Each search opens in a new tab; you review it yourself. Every search you open is recorded in the audit trail", linked && c ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" and linked to case ", (0, jsx_runtime_1.jsx)("b", { children: c.ref })] }) : null, "."] }), actions: c ? (0, jsx_runtime_1.jsxs)("button", { className: "btn", disabled: !ready, onClick: fill, title: "Fill in the name, date of birth and country from the active case", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.UserCheck, { size: 16 }), " Use active case: ", c.profile.full_name] }) : undefined }), wrong && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "bad", title: "Quick Search could not be loaded.", children: ["The AML Intelligence server did not return the Quick Search page. This usually means the server is still running an older version: close the black server window, start ", (0, jsx_runtime_1.jsx)("b", { children: "START_WEB.bat" }), " (or START_AML.bat) again and refresh this page with Ctrl + F5.", serverVersion && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" The server that answered is version ", (0, jsx_runtime_1.jsx)("b", { children: serverVersion }), "; Quick Search needs ", (0, jsx_runtime_1.jsx)("b", { children: "1.7.1 or later" }), "."] }), ' ', "If it still appears after restarting, an old server is still running in the background: open Task Manager \u2192 Details \u2192 select", (0, jsx_runtime_1.jsx)("b", { children: " python.exe" }), " \u2192 End task, then start again. Meanwhile you can use ", (0, jsx_runtime_1.jsx)("b", { children: "AML_Quick_Search.html" }), " from the AML_Intelligence folder."] }), (0, jsx_runtime_1.jsx)("iframe", { ref: frame, onLoad: () => {
                    // Never show the application inside itself: accept only the real Quick Search page.
                    let ok = false;
                    try {
                        ok = !!frame.current?.contentDocument?.getElementById('banner') && frame.current?.contentDocument?.title.includes('Quick Search');
                    }
                    catch {
                        ok = false;
                    }
                    setWrong(!ok);
                    if (!ok && frame.current)
                        frame.current.src = 'about:blank';
                }, src: "/quick-search.html", title: "AML Quick Search", allow: "clipboard-write", style: { display: wrong ? 'none' : 'block', width: '100%', height: 'calc(100vh - 190px)', minHeight: 520, border: '1px solid var(--line)', borderRadius: 12, background: '#fff' } })] });
}

},
"pages/ReportAnalysis":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ReportAnalysis;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const App_1 = require("App");
const ui_1 = require("ui");
const NewInvestigation_1 = require("pages/NewInvestigation");
function ReportAnalysis({ id }) {
    const [c, setC] = (0, react_1.useState)(null);
    const [job, setJob] = (0, react_1.useState)(null);
    const [ocr, setOcr] = (0, react_1.useState)(true);
    const [lang, setLang] = (0, react_1.useState)('eng');
    const [over, setOver] = (0, react_1.useState)(false);
    const [viewDoc, setViewDoc] = (0, react_1.useState)(null);
    const [manual, setManual] = (0, react_1.useState)(false);
    const ref = (0, react_1.useRef)(null);
    const toast = (0, ui_1.useToast)();
    const [issue, report] = (0, react_1.useState)('');
    const [uploading, start] = (0, react_1.useState)(false);
    const load = () => id && api_1.api.get('/cases/' + id).then(setC).catch(e => report(e.message));
    const upload = async (files, useOcr = ocr) => {
        if (!files.length || !id || uploading)
            return;
        if (files.some(f => !f.size || !f.name.toLowerCase().endsWith('.pdf'))) {
            report('Choose non-empty PDF files. No files were added.');
            return;
        }
        report('');
        start(true);
        const fd = new FormData();
        files.forEach(f => fd.append('files', f));
        fd.append('ocr_enabled', String(useOcr));
        fd.append('ocr_lang', lang);
        try {
            const j = await api_1.api.post(`/cases/${id}/documents`, fd);
            setJob(j);
            const done = await (0, api_1.waitJob)(j.id, setJob);
            await load();
            const results = Array.isArray(done.result) ? done.result : [];
            if (done.status !== 'completed' || results.length !== files.length || results.some((r) => r.error)) {
                report('Some reports could not be processed. Check the files listed below and retry only missing reports.');
                return;
            }
            const n = results.reduce((a, r) => a + Number(r.candidates || 0), 0);
            if (!n)
                report('No records were detected. Check the original PDF and add any missed candidates manually.');
            else
                toast(n + ' records extracted. Check them against the original.', 'ok');
        }
        catch (e) {
            report(e.message);
            await load();
        }
        finally {
            start(false);
        }
    };
    (0, react_1.useEffect)(() => { load(); const p = id ? (0, NewInvestigation_1.takePending)(id) : null; if (p)
        upload(p.files, p.ocr); }, [id]);
    if (!id)
        return (0, jsx_runtime_1.jsx)(App_1.NeedCase, { page: "analysis" });
    if (!c && issue)
        return (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "bad", children: [issue, " ", (0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => load(), children: "Try again" })] });
    if (!c)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading\u2026"] });
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [issue && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: issue }), uploading && (0, jsx_runtime_1.jsxs)("div", { role: "status", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Reading reports and comparing identities. Keep this page open."] }), (0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Screening reports", desc: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["Import provider reports for ", (0, jsx_runtime_1.jsx)("b", { children: c.profile.full_name }), " (", c.ref, "). Candidates are identified automatically with page-level evidence; check every extraction against the original page."] }), actions: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: () => setManual(true), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.PlusCircle, { size: 16 }), "Add candidate manually"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: () => (0, App_1.go)(`match/${id}`), disabled: uploading || !c.candidates.length, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.UserSearch, { size: 16 }), "Review matches"] })] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "grid", style: { gridTemplateColumns: 'minmax(0, 2fr) minmax(280px, 1fr)', alignItems: 'start', marginBottom: 14 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: `dropzone ${over ? 'over' : ''}`, onClick: () => ref.current?.click(), onDragOver: e => { e.preventDefault(); setOver(true); }, onDragLeave: () => setOver(false), onDrop: e => { e.preventDefault(); setOver(false); upload(Array.from(e.dataTransfer.files)); }, role: "button", tabIndex: 0, onKeyDown: e => { if (['Enter', ' '].includes(e.key)) {
                            e.preventDefault();
                            ref.current?.click();
                        } }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileUp, { size: 28 }), (0, jsx_runtime_1.jsx)("div", { children: (0, jsx_runtime_1.jsx)("b", { children: "Drop screening report PDFs here or click to browse" }) }), (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: "Text PDFs are read directly; scanned pages use local OCR when available. Files are encrypted at rest." }), (0, jsx_runtime_1.jsx)("input", { ref: ref, type: "file", multiple: true, hidden: true, accept: ".pdf,application/pdf", onChange: e => { upload(Array.from(e.target.files || [])); e.target.value = ''; } })] }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Import options", children: [(0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: ocr, onChange: e => setOcr(e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { children: "Local OCR for scanned pages" })] }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "OCR language", hint: "Requires the Tesseract language pack", children: (0, jsx_runtime_1.jsx)("select", { className: "input", value: lang, onChange: e => setLang(e.target.value), children: [['eng', 'English'], ['eng+ell', 'English + Greek'], ['ell', 'Greek'], ['eng+rus', 'English + Russian'], ['eng+ara', 'English + Arabic']].map(([k, v]) => (0, jsx_runtime_1.jsx)("option", { value: k, children: v }, k)) }) })] })] }), job && (0, jsx_runtime_1.jsx)("div", { style: { marginBottom: 14 }, children: (0, jsx_runtime_1.jsx)(ui_1.JobPanel, { job: job, onCancel: () => api_1.api.post(`/jobs/${job.id}/cancel`) }) }), c.documents.length === 0 ? (0, jsx_runtime_1.jsx)(ui_1.Card, { children: (0, jsx_runtime_1.jsx)(ui_1.Empty, { icon: (0, jsx_runtime_1.jsx)(lucide_react_1.FileUp, { size: 30 }), title: "No reports imported yet" }) }) :
                (0, jsx_runtime_1.jsx)("div", { className: "col", style: { gap: 14 }, children: c.documents.map((d) => {
                        const declared = d.declared_counts?.length ? Math.max(...d.declared_counts) : null;
                        const cands = c.candidates.filter((k) => k.document_id === d.id);
                        const reconciled = declared !== null && declared === d.extracted_count;
                        return (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row", children: [d.filename, (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: d.warnings.length ? 'warn' : 'ok', children: d.status }), d.provider_hint && (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "info", children: ["Detected: ", d.provider_hint] })] }), actions: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => setViewDoc(d), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Eye, { size: 14 }), "Extracted text"] }), (0, jsx_runtime_1.jsx)("a", { className: "btn sm", href: (0, api_1.fileUrl)(`/cases/${id}/documents/${d.id}/file`), target: "_blank", rel: "noreferrer", children: "Original PDF" })] }), children: [(0, jsx_runtime_1.jsxs)("div", { className: "grid g4", style: { marginBottom: 12 }, children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h4", { children: "Pages" }), (0, jsx_runtime_1.jsx)("b", { children: d.page_count }), d.ocr_pages?.length > 0 && (0, jsx_runtime_1.jsxs)("div", { className: "small muted", children: ["OCR on page(s) ", d.ocr_pages.join(', ')] })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h4", { children: "Candidate count" }), (0, jsx_runtime_1.jsx)("b", { children: d.extracted_count }), " extracted", declared !== null ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u00B7 report states ", (0, jsx_runtime_1.jsx)("b", { children: declared })] }) : (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: "Report does not state a count" }), (0, jsx_runtime_1.jsx)("div", { children: declared !== null && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: reconciled ? 'ok' : 'bad', children: reconciled ? 'Reconciled' : 'Count mismatch — review' }) })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h4", { children: "Imported" }), (0, api_1.fmtDate)(d.uploaded_at), (0, jsx_runtime_1.jsxs)("div", { className: "mono tiny muted", children: ["SHA-256 ", d.sha256.slice(0, 16), "\u2026"] })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h4", { children: "Security" }), d.injection?.length ? (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: "bad", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ShieldX, { size: 12 }), d.injection.length, " instruction-like line(s) ignored"] }) : (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "ok", children: "No embedded instructions found" })] })] }), d.report_customer && Object.keys(d.report_customer).length > 0 && (0, jsx_runtime_1.jsxs)("div", { className: "card", style: { padding: '10px 12px', marginBottom: 10, background: 'var(--surface-2)' }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("b", { className: "small", children: "Customer data this report was screened with" }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (d.consistency || []).some((x) => x.level === 'info') && (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: async () => { try {
                                                        const r = await api_1.api.post(`/cases/${id}/documents/${d.id}/apply-customer`);
                                                        toast(`Added to profile: ${r.added.join(', ')}`, 'ok');
                                                        load();
                                                    }
                                                    catch (e) {
                                                        toast(e.message, 'bad');
                                                    } }, children: "Fill missing profile fields" })] }), (0, jsx_runtime_1.jsx)("div", { className: "small", style: { margin: '4px 0' }, children: Object.entries(d.report_customer).filter(([k]) => k !== 'subject_type').map(([k, v]) => (0, jsx_runtime_1.jsxs)("span", { style: { marginRight: 14 }, children: [(0, jsx_runtime_1.jsxs)("span", { className: "muted", children: [k.replace(/_/g, ' '), ":"] }), " ", Array.isArray(v) ? v.map((x) => `${x.type} ${x.number}`).join(', ') : v] }, k)) }), (0, jsx_runtime_1.jsx)("div", { className: "row", style: { gap: 6 }, children: (d.consistency || []).filter((x) => x.level !== 'info').map((x, i) => (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: x.level === 'ok' ? 'ok' : 'bad', children: [x.field, ": ", x.level === 'ok' ? 'matches case' : 'DIFFERS from case'] }, i)) })] }), d.warnings.length > 0 && (0, jsx_runtime_1.jsx)("div", { className: "col", style: { marginBottom: 10 }, children: d.warnings.map((w, i) => (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: /mismatch|states \d+ candidate|missing|No candidate|instruction/i.test(w) ? 'bad' : 'warn', children: w }, i)) }), d.injection?.length > 0 && (0, jsx_runtime_1.jsxs)("details", { className: "section", style: { marginBottom: 10 }, children: [(0, jsx_runtime_1.jsxs)("summary", { children: [(0, jsx_runtime_1.jsx)(lucide_react_1.AlertTriangle, { size: 15 }), "Instruction-like text found in the report (not executed)"] }), (0, jsx_runtime_1.jsx)("div", { className: "inner lines", children: d.injection.map((l, i) => (0, jsx_runtime_1.jsxs)("div", { className: "hit", children: [(0, jsx_runtime_1.jsxs)("span", { className: "ln", children: ["p", l.page, ":", l.line] }), (0, jsx_runtime_1.jsx)("span", { children: l.text })] }, i)) })] }), d.unassigned?.length > 0 && (0, jsx_runtime_1.jsxs)("details", { className: "section", style: { marginBottom: 10 }, children: [(0, jsx_runtime_1.jsxs)("summary", { children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileWarning, { size: 15 }), d.unassigned.length, " labelled line(s) outside any candidate record"] }), (0, jsx_runtime_1.jsx)("div", { className: "inner lines", children: d.unassigned.map((l, i) => (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("span", { className: "ln", children: ["p", l.page, ":", l.line] }), (0, jsx_runtime_1.jsx)("span", { children: l.text })] }, i)) })] }), (0, jsx_runtime_1.jsxs)("details", { className: "section", open: cands.length < 10, children: [(0, jsx_runtime_1.jsxs)("summary", { children: [cands.length, " records checked \u00B7 ", cands.filter((k) => (k.resolution?.queue || k.review.group) === 'matches').length, " potential or confirmed \u00B7 Show extraction details"] }), (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "#" }), (0, jsx_runtime_1.jsx)("th", { children: "Candidate" }), (0, jsx_runtime_1.jsx)("th", { children: "Pages" }), (0, jsx_runtime_1.jsx)("th", { children: "Provider classification" }), (0, jsx_runtime_1.jsx)("th", { children: "Provider score" }), (0, jsx_runtime_1.jsx)("th", { children: "Fields" }), (0, jsx_runtime_1.jsx)("th", { children: "Notes" })] }) }), (0, jsx_runtime_1.jsxs)("tbody", { children: [cands.map((k) => (0, jsx_runtime_1.jsxs)("tr", { className: "clickable", onClick: () => (0, App_1.go)(`match/${id}?c=${k.id}`), children: [(0, jsx_runtime_1.jsx)("td", { children: k.seq }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("b", { children: k.name }) }), (0, jsx_runtime_1.jsx)("td", { children: (k.pages || []).join(', ') }), (0, jsx_runtime_1.jsx)("td", { children: k.provider_classification }), (0, jsx_runtime_1.jsx)("td", { children: k.provider_score ?? '—' }), (0, jsx_runtime_1.jsx)("td", { children: Object.keys(k.attributes).length }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: k.warnings?.map((w, i) => (0, jsx_runtime_1.jsx)("div", { className: "muted", children: w }, i)) })] }, k.id)), !cands.length && (0, jsx_runtime_1.jsx)("tr", { children: (0, jsx_runtime_1.jsx)("td", { colSpan: 7, children: (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: "No candidates recognised in this file", children: "Add them manually from the original pages." }) }) })] })] })] })] }, d.id);
                    }) }), viewDoc && (0, jsx_runtime_1.jsx)(PagesModal, { caseId: id, doc: viewDoc, onClose: () => setViewDoc(null) }), manual && (0, jsx_runtime_1.jsx)(ManualCandidate, { caseId: id, docs: c.documents, onClose: () => setManual(false), onDone: () => { setManual(false); load(); toast('Candidate added', 'ok'); } })] });
}
function PagesModal({ caseId, doc, onClose }) {
    const [pages, setPages] = (0, react_1.useState)(null);
    const [p, setP] = (0, react_1.useState)(1);
    (0, react_1.useEffect)(() => { api_1.api.get(`/cases/${caseId}/documents/${doc.id}/pages`).then(setPages); }, []);
    const page = pages?.find(x => x.page === p);
    return (0, jsx_runtime_1.jsx)(ui_1.Modal, { title: `${doc.filename} — extracted text`, wide: true, onClose: onClose, children: !pages ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("div", { className: "row", style: { marginBottom: 8 }, children: pages.map(x => (0, jsx_runtime_1.jsxs)("button", { className: `chip ${x.page === p ? 'on' : ''}`, onClick: () => setP(x.page), children: ["Page ", x.page, x.method.startsWith('local OCR') ? ' (OCR)' : ''] }, x.page)) }), page && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "small muted", style: { marginBottom: 6 }, children: ["Method: ", page.method, page.confidence != null && ` · OCR confidence ${page.confidence}% — verify against the image`] }), (0, jsx_runtime_1.jsxs)("div", { className: "lines card", style: { maxHeight: 460, overflow: 'auto' }, children: [page.text.split('\n').map((l, i) => (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("span", { className: "ln", children: i + 1 }), (0, jsx_runtime_1.jsx)("span", { children: l || ' ' })] }, i)), !page.text.trim() && (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: "No text on this page", children: "It may be an image. Use OCR or transcribe manually." })] })] })] }) });
}
const MANUAL_FIELDS = [['entity_type', 'Entity type'], ['dob', 'Date of birth'], ['nationality', 'Nationality'], ['residence', 'Country of residence'], ['place_of_birth', 'Place of birth'],
    ['gender', 'Gender'], ['occupation', 'Occupation'], ['registration_number', 'Registration number'], ['lei', 'LEI'], ['reference_id', 'Reference ID'], ['reason_listed', 'Reason listed'], ['risk_category', 'Risk category'], ['provider_classification', 'Provider classification'], ['provider_score', 'Provider score']];
function ManualCandidate({ caseId, docs, onClose, onDone }) {
    const [name, setName] = (0, react_1.useState)('');
    const [attrs, setAttrs] = (0, react_1.useState)({});
    const [doc, setDoc] = (0, react_1.useState)(docs[0]?.id ? String(docs[0].id) : '');
    const [page, setPage] = (0, react_1.useState)('');
    const [err, setErr] = (0, react_1.useState)('');
    return (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: "Add candidate manually", wide: true, onClose: onClose, footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: onClose, children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: "btn primary", disabled: !name.trim(), onClick: async () => { try {
                        await api_1.api.post(`/cases/${caseId}/candidates`, { name, attributes: attrs, page: page ? Number(page) : null, document_id: doc ? Number(doc) : null });
                        onDone();
                    }
                    catch (e) {
                        setErr(e.message);
                    } }, children: "Add candidate" })] }), children: [(0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", children: "Transcribe values exactly as printed. Do not enter source/listing dates as dates of birth. The candidate is labelled as manually entered." }), (0, jsx_runtime_1.jsxs)("div", { className: "grid g3", style: { marginTop: 12 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Candidate name", required: true, style: { gridColumn: 'span 2' }, children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: name, onChange: e => setName(e.target.value) }) }), (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Report", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: doc, onChange: e => setDoc(e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "None" }), docs.map(d => (0, jsx_runtime_1.jsx)("option", { value: d.id, children: d.filename }, d.id))] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Page", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "number", min: 1, style: { width: 80 }, value: page, onChange: e => setPage(e.target.value) }) })] }), MANUAL_FIELDS.map(([k, l]) => (0, jsx_runtime_1.jsx)(ui_1.Field, { label: l, children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: attrs[k] || '', onChange: e => setAttrs({ ...attrs, [k]: e.target.value }) }) }, k))] }), err && (0, jsx_runtime_1.jsx)("div", { style: { marginTop: 10 }, children: (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: err }) })] });
}

},
"pages/Reports":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = Reports;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const App_1 = require("App");
const ui_1 = require("ui");
const FORMATS = [
    ['pdf', 'PDF', lucide_react_1.FileText, 'Formatted report for the case file'], ['docx', 'Microsoft Word', lucide_react_1.FileType2, 'Editable report'],
    ['xlsx', 'Excel', lucide_react_1.FileSpreadsheet, 'Sheets for candidates, comparison and sources'], ['html', 'HTML', lucide_react_1.Globe, 'Clickable source links; printable'],
    ['json', 'JSON', lucide_react_1.FileJson, 'Structured data for other AML systems'],
];
function Reports() {
    const { cases, activeCase, setActiveCase, route } = (0, App_1.useApp)();
    const [cid, setCid] = (0, react_1.useState)(Number(route.query.get('case')) || activeCase);
    const [c, setC] = (0, react_1.useState)(null);
    const [detailed, setDetailed] = (0, react_1.useState)(true);
    const [scope, setScope] = (0, react_1.useState)('all');
    const [picked, setPicked] = (0, react_1.useState)([]);
    const [busy, setBusy] = (0, react_1.useState)('');
    const toast = (0, ui_1.useToast)();
    const [error, setError] = (0, react_1.useState)('');
    (0, react_1.useEffect)(() => {
        let current = true;
        setC(null);
        setPicked([]);
        setScope('all');
        setError('');
        if (cid)
            api_1.api.get('/cases/' + cid).then(x => { if (current)
                setC(x); }).catch(e => { if (current)
                setError(e.message); });
        return () => { current = false; };
    }, [cid]);
    (0, react_1.useEffect)(() => { if (!cid && activeCase)
        setCid(activeCase); }, [activeCase]);
    const gen = async (fmt) => {
        if (!c || cid !== c.id || busy)
            return;
        setBusy(fmt);
        try {
            await (0, api_1.download)(`/cases/${cid}/report?format=${fmt}&detailed=${detailed}&scope=${scope}&candidates=${picked.join(',')}`);
            toast('Report generated and recorded in the audit trail', 'ok');
        }
        catch (e) {
            toast(e.message, 'bad');
        }
        finally {
            setBusy('');
        }
    };
    const undecided = c ? c.candidates.filter((k) => !k.review.complete).length : 0;
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Reports", desc: "Choose a case and export the comparison, evidence and decision history. Review unresolved items before issuing a final report." }), (0, jsx_runtime_1.jsxs)("div", { className: "grid", style: { gridTemplateColumns: 'minmax(300px, 1fr) minmax(0, 2fr)', alignItems: 'start' }, children: [(0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Report scope", children: (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Case", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: cid || '', onChange: e => { const target = Number(e.target.value) || null; setCid(target); if (target)
                                            setActiveCase(target); }, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Select\u2026" }), cases.map(x => (0, jsx_runtime_1.jsxs)("option", { value: x.id, children: [x.ref, " \u2014 ", x.profile.full_name, x.is_demo ? ' (DEMO)' : ''] }, x.id))] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("button", { className: `chip ${detailed ? 'on' : ''}`, onClick: () => setDetailed(true), children: "Detailed investigation report" }), (0, jsx_runtime_1.jsx)("button", { className: `chip ${!detailed ? 'on' : ''}`, onClick: () => setDetailed(false), children: "Summary report" })] }), c && (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Include records", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: scope, onChange: e => { setScope(e.target.value); setPicked([]); }, children: [(0, jsx_runtime_1.jsx)("option", { value: "all", children: "All records or custom selection" }), (0, jsx_runtime_1.jsxs)("option", { value: "significant", disabled: !c.candidates.some((k) => ['potential', 'positive'].includes(k.resolution?.code)), children: ["Potential and confirmed matches (", c.candidates.filter((k) => ['potential', 'positive'].includes(k.resolution?.code)).length, ")"] }), (0, jsx_runtime_1.jsxs)("option", { value: "shortlist", disabled: !c.candidates.some((k) => k.review.group === 'matches'), children: ["All review leads including name matches (", c.candidates.filter((k) => k.review.group === 'matches').length, ")"] }), (0, jsx_runtime_1.jsxs)("option", { value: "positive", disabled: !c.triage.groups.positive, children: ["Positive Matches only (", c.triage.groups.positive || 0, ")"] })] }) }), c && scope === 'all' && (0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: (0, jsx_runtime_1.jsxs)("details", { className: "section", children: [(0, jsx_runtime_1.jsxs)("summary", { children: [picked.length ? picked.length + " records selected" : "All records included", " \u00B7 Edit scope"] }), c.candidates.map((k) => (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: picked.includes(k.id), onChange: e => setPicked(e.target.checked ? [...picked, k.id] : picked.filter(x => x !== k.id)) }), (0, jsx_runtime_1.jsxs)("span", { className: "small", children: ["#", k.seq, " ", k.name, " ", (0, jsx_runtime_1.jsxs)("span", { className: "muted", children: ["\u00B7 ", k.decision?.decision || 'no decision'] })] })] }, k.id))] }) })] }) }), (0, jsx_runtime_1.jsx)("div", { className: "col", style: { gap: 12 }, children: !cid ? (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", children: "Select a case." }) : error ? (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "bad", children: error }) : !c ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => (0, App_1.go)('case/' + cid), children: "Back to case" }), (0, jsx_runtime_1.jsxs)("span", { className: "muted small", children: [c.profile.full_name, " \u00B7 ", c.status] })] }), !c.candidates.length && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: "No records detected. Verify the source before finalising." }), undecided > 0 && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "warn", children: [undecided, " unresolved records. This is a working report."] }), c.is_demo && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", children: "Demonstration case: the report is marked \u201CDEMONSTRATION \u2014 FICTIONAL DATA\u201D and simulated results are labelled." }), (0, jsx_runtime_1.jsx)("div", { className: "grid g2", children: FORMATS.map(([k, l, Icon, d]) => (0, jsx_runtime_1.jsxs)("button", { className: "metric", onClick: () => gen(k), disabled: !!busy, children: [(0, jsx_runtime_1.jsxs)("span", { className: "label", children: [(0, jsx_runtime_1.jsx)(Icon, { size: 16 }), l] }), (0, jsx_runtime_1.jsx)("span", { className: "sub", children: d }), (0, jsx_runtime_1.jsxs)("span", { className: "row small", children: [busy === k ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : (0, jsx_runtime_1.jsx)(lucide_react_1.Download, { size: 14 }), "Generate & download"] })] }, k)) }), (0, jsx_runtime_1.jsx)("p", { className: "small muted", children: "Each report receives a unique ID and a SHA-256 content fingerprint that is written to the audit trail. Exported files leave the encrypted store \u2014 handle them under your data-protection policy." })] }) })] })] });
}

},
"pages/Research":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = Research;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const App_1 = require("App");
const ui_1 = require("ui");
const MatchCenter_1 = require("pages/MatchCenter");
const MODES = {
    pep: { title: 'PEP & RCA research', icon: lucide_react_1.Scale, cats: ['PEP', 'RCA', 'Public information'],
        desc: 'Public-source discovery of public roles and reported family links for individual candidates.',
        limits: ['Sources: UK Parliament members, Wikidata position-held claims and Wikidata family links to public-role holders, plus encyclopedia search.',
            'This is NOT comprehensive global PEP or RCA screening. Absence of results does not mean a person is not a PEP or RCA.',
            'A public role or a family link is a lead; confirm office, dates, jurisdiction and the applicable PEP/RCA definition from original sources.'] },
    adverse: { title: 'Adverse media', icon: lucide_react_1.Newspaper, cats: ['Adverse media', 'News', 'Official / regulatory', 'Search engine'],
        desc: 'Targeted news and official-source searches for financial-crime topics, with multilingual (English/Greek) adverse keywords.',
        limits: ['GDELT covers roughly the last three months of indexed news; RSS sources cover recent items only. Optional keyed APIs are off until you enable them.',
            'Topic and legal-stage labels are keyword hints. Distinguish allegation, investigation, charge, conviction and acquittal by reading the original article.',
            'Negative news about a similarly named person is not adverse information about the customer unless identity is established.'] },
    corporate: { title: 'Corporate intelligence', icon: lucide_react_1.Building2, cats: ['Corporate', 'Official / regulatory', 'Public information'],
        desc: 'Legal-entity records (GLEIF LEI), official notices and registry lookups for corporate candidates and customers.',
        limits: ['GLEIF covers entities that hold an LEI. Company registries without an open API are offered as manual browser searches only.',
            'Directors, shareholders and UBOs must be verified in the official registry of the relevant jurisdiction.'] },
};
function Research({ id, mode }) {
    const M = MODES[mode];
    const [c, setC] = (0, react_1.useState)(null);
    const [cat, setCat] = (0, react_1.useState)(null);
    const [picked, setPicked] = (0, react_1.useState)([]);
    const [consent, setConsent] = (0, react_1.useState)(false);
    const [job, setJob] = (0, react_1.useState)(null);
    const [links, setLinks] = (0, react_1.useState)(null);
    const [topic, setTopic] = (0, react_1.useState)('');
    const { meta } = (0, App_1.useApp)();
    const toast = (0, ui_1.useToast)();
    const load = () => id && api_1.api.get(`/cases/${id}`).then(x => {
        setC(x);
        setPicked(p => p.length ? p : x.candidates.filter((k) => ['Positive Match', 'Possible Match'].includes(k.decision?.decision || k.provider_classification)).map((k) => k.id));
    });
    (0, react_1.useEffect)(() => { load(); api_1.api.get('/research/catalogue').then(setCat); }, [id]);
    const catOf = (0, react_1.useMemo)(() => Object.fromEntries((cat?.sources || []).map((s) => [s.name, s.category])), [cat]);
    if (!id)
        return (0, jsx_runtime_1.jsx)(App_1.NeedCase, { page: mode });
    if (!c || !cat)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading\u2026"] });
    const findings = c.findings.filter((f) => M.cats.includes(catOf[f.source] || '') || (f.is_simulated && (mode === 'adverse' ? f.source_type !== 'Corporate' : mode === 'corporate' ? f.source_type === 'Corporate' : false))
        || (mode === 'adverse' && (f.topic || []).length > 0));
    const topics = Array.from(new Set(findings.flatMap((f) => [...(f.topic || []), ...(f.legal_stage ? [f.legal_stage] : [])])));
    const shown = topic ? findings.filter((f) => (f.topic || []).includes(topic) || f.legal_stage === topic) : findings;
    const candName = (kid) => c.candidates.find((k) => k.id === kid)?.name;
    const pepSkip = mode === 'pep' && c.subject_type === 'corporate';
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row", children: [(0, jsx_runtime_1.jsx)(M.icon, { size: 20 }), M.title] }), desc: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [M.desc, " Case ", (0, jsx_runtime_1.jsx)("b", { children: c.ref }), " \u2014 ", c.profile.full_name, "."] }), actions: (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", disabled: !picked.length || pepSkip || meta.settings.offline_mode, onClick: () => setConsent(true), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Globe, { size: 16 }), "Research ", picked.length, " candidate(s)"] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "grid", style: { gridTemplateColumns: 'minmax(280px, 1fr) minmax(0, 2.4fr)', alignItems: 'start' }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 14 }, children: [(0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Candidates to research", children: [(0, jsx_runtime_1.jsxs)("div", { className: "col", children: [c.candidates.map((k) => (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: picked.includes(k.id), onChange: e => setPicked(e.target.checked ? [...picked, k.id] : picked.filter(x => x !== k.id)) }), (0, jsx_runtime_1.jsxs)("span", { className: "small", children: [(0, jsx_runtime_1.jsx)("b", { children: k.name }), " ", (0, jsx_runtime_1.jsxs)("span", { className: "muted", children: ["#", k.seq, " \u00B7 ", k.decision?.decision || k.provider_classification] }), (0, jsx_runtime_1.jsx)("button", { className: "btn ghost sm", style: { minHeight: 20, padding: '0 4px' }, onClick: async (e) => { e.preventDefault(); setLinks({ name: k.name, items: await api_1.api.get(`/research/links?name=${encodeURIComponent(k.name)}`) }); }, children: "manual links" })] })] }, k.id)), !c.candidates.length && (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: "No candidates. Import a screening report first." })] }), (0, jsx_runtime_1.jsx)("p", { className: "tiny muted", children: "Pre-selected: candidates classified Positive or Possible Match by the provider or the analyst." })] }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Coverage & limitations", children: [(0, jsx_runtime_1.jsx)("ul", { className: "list-plain small", children: M.limits.map((l, i) => (0, jsx_runtime_1.jsx)("li", { children: l }, i)) }), pepSkip && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", children: "This is a corporate case \u2014 PEP/RCA connectors apply to individuals and are skipped." }), meta.settings.offline_mode && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: "Offline mode is on (Settings): external research is disabled." })] }), mode === 'corporate' && c.subject_type === 'corporate' && (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "Ownership & control (from customer profile)", children: [['directors', 'shareholders', 'ubos'].map(k => (0, jsx_runtime_1.jsxs)("div", { className: "small", style: { marginBottom: 6 }, children: [(0, jsx_runtime_1.jsxs)("b", { children: [{ directors: 'Directors', shareholders: 'Shareholders', ubos: 'UBOs' }[k], ":"] }), " ", c.profile[k] || (0, jsx_runtime_1.jsx)("span", { className: "muted", children: "not recorded" })] }, k)), (0, jsx_runtime_1.jsx)("p", { className: "tiny muted", children: "Screen each director/UBO as a separate individual investigation where required by your procedures." })] }), links && (0, jsx_runtime_1.jsx)(ui_1.Card, { title: `Manual searches — ${links.name}`, children: (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 4 }, children: [links.items.filter(l => mode !== 'corporate' || /Official|Corporate|Companies|Open|GLEIF/i.test(l.engine + l.topic)).map((l, i) => (0, jsx_runtime_1.jsxs)("a", { className: "small", href: l.url, target: "_blank", rel: "noopener noreferrer", children: [l.engine, " \u2014 ", l.topic, " ", (0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 11 })] }, i)), (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "Manual browser searches \u2014 not automatic integrations. Record relevant results in Evidence & Sources." })] }) })] }), (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 12 }, children: [job && (0, jsx_runtime_1.jsx)(ui_1.JobPanel, { job: job, onCancel: () => api_1.api.post(`/jobs/${job.id}/cancel`) }), topics.length > 0 && (0, jsx_runtime_1.jsxs)("div", { className: "chip-select", children: [(0, jsx_runtime_1.jsxs)("button", { className: `chip ${!topic ? 'on' : ''}`, onClick: () => setTopic(''), children: ["All (", findings.length, ")"] }), topics.map(t => (0, jsx_runtime_1.jsx)("button", { className: `chip ${topic === t ? 'on' : ''}`, onClick: () => setTopic(t), children: t }, t))] }), shown.length === 0 ? (0, jsx_runtime_1.jsx)(ui_1.Card, { children: (0, jsx_runtime_1.jsx)(ui_1.Empty, { icon: (0, jsx_runtime_1.jsx)(M.icon, { size: 28 }), title: "No findings recorded for this category", children: "Run research for selected candidates. Failed or skipped sources are shown in the run panel \u2014 never as \u201Cno results\u201D." }) }) :
                                shown.map((f) => (0, jsx_runtime_1.jsx)(MatchCenter_1.FindingCard, { f: f, caseId: id, verification: meta.verification, onChanged: load, showCandidate: f.candidate_id ? `candidate: ${candName(f.candidate_id)}` : 'case-level' }, f.id)), c.runs.filter((r) => r.kind === 'research').slice(0, 3).map((r) => (0, jsx_runtime_1.jsxs)("details", { className: "section", children: [(0, jsx_runtime_1.jsxs)("summary", { children: ["Research run for \u201C", r.candidate_name, "\u201D \u2014 ", r.lead_count, " lead(s), ", r.errors.length, " error(s)"] }), (0, jsx_runtime_1.jsxs)("div", { className: "inner", children: [(0, jsx_runtime_1.jsx)("table", { className: "tbl", children: (0, jsx_runtime_1.jsx)("tbody", { children: Object.entries(r.statuses).map(([s, v]) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { className: "small", children: s }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: /Completed/.test(v.status) ? 'ok' : /Unavailable|Error/.test(v.status) ? 'bad' : 'warn', children: v.status }) }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: v.results })] }, s)) }) }), r.errors.map((e, i) => (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [e.source, ": ", e.error] }, i))] })] }, r.id))] })] }), consent && (0, jsx_runtime_1.jsx)(MatchCenter_1.ConsentModal, { caseId: id, cands: c.candidates.filter((k) => picked.includes(k.id)), subjectType: c.subject_type, defaultCategories: M.cats, onClose: () => setConsent(false), onStarted: async (j) => { setConsent(false); setJob(j); const d = await (0, api_1.waitJob)(j.id, setJob); load(); if (d.status === 'completed')
                    toast('Research complete — results are unverified leads', 'ok'); } })] });
}

},
"pages/Sanctions":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RefreshCw = void 0;
exports.default = Sanctions;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
Object.defineProperty(exports, "RefreshCw", { enumerable: true, get: function () { return lucide_react_1.RefreshCw; } });
const api_1 = require("api");
const App_1 = require("App");
const ui_1 = require("ui");
const disclosure_1 = require("disclosure");
function Sanctions({ id }) {
    const [c, setC] = (0, react_1.useState)(null);
    const [lists, setLists] = (0, react_1.useState)(null);
    const [job, setJob] = (0, react_1.useState)(null);
    const [srcs, setSrcs] = (0, react_1.useState)(['OFAC', 'OFAC_CONS', 'UN', 'UK', 'EU']);
    const [refresh, setRefresh] = (0, react_1.useState)(false);
    const [hit, setHit] = (0, react_1.useState)(null);
    const { meta } = (0, App_1.useApp)();
    const toast = (0, ui_1.useToast)();
    const disclose = (0, disclosure_1.useDisclose)();
    const load = () => { if (id) {
        api_1.api.get(`/cases/${id}`).then(setC);
        api_1.api.get('/lists').then(setLists);
    } };
    (0, react_1.useEffect)(() => { load(); }, [id]);
    if (!id)
        return (0, jsx_runtime_1.jsx)(App_1.NeedCase, { page: "sanctions" });
    if (!c || !lists)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading\u2026"] });
    const runs = c.runs.filter((r) => r.kind === 'sanctions');
    const run = runs[0];
    const start = async () => {
        try {
            const did = await disclose('sanctions', id, { sources: srcs.length ? srcs : null });
            if (!did)
                return;
            const j = await api_1.api.post(`/cases/${id}/sanctions`, { sources: srcs, refresh, disclosure_id: did });
            setJob(j);
            const d = await (0, api_1.waitJob)(j.id, setJob);
            load();
            if (d.status === 'completed')
                toast(d.result.complete ? `Screening complete — ${d.result.hits} potential match(es)` : `Screening INCOMPLETE — ${d.result.hits} potential match(es); see source status`, d.result.complete ? 'ok' : 'bad');
        }
        catch (e) {
            toast(e.message, 'bad');
        }
    };
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Sanctions screening", desc: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["Independent name screening of ", (0, jsx_runtime_1.jsx)("b", { children: c.profile.full_name }), " (and aliases) against official lists, matched locally. Complements \u2014 does not replace \u2014 your commercial screening provider."] }), actions: (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: start, disabled: !srcs.length || (job && ['queued', 'running'].includes(job.status)), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.PlayCircle, { size: 16 }), "Run screening"] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "grid g2", style: { marginBottom: 14 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Official sources", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.ShieldAlert, { size: 16 }), children: (0, jsx_runtime_1.jsxs)("div", { className: "col", children: [Object.values(lists).map((l) => (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: srcs.includes(l.key), onChange: e => setSrcs(e.target.checked ? [...srcs, l.key] : srcs.filter(x => x !== l.key)) }), (0, jsx_runtime_1.jsxs)("span", { children: [(0, jsx_runtime_1.jsx)("b", { children: l.label }), " ", (0, jsx_runtime_1.jsx)("span", { className: `dot ${!l.cached ? 'bad' : l.stale ? 'warn' : 'ok'}` }), " ", (0, jsx_runtime_1.jsx)("span", { className: "small muted", children: l.cached ? `${l.meta.count.toLocaleString()} records · published ${l.meta.published} · retrieved ${(0, api_1.fmtDate)(l.meta.retrieved_at)} (${l.meta.mode})` : 'Not downloaded yet — will download on first run' }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: l.coverage })] })] }, l.key)), (0, jsx_runtime_1.jsxs)("label", { className: "check", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: refresh, onChange: e => setRefresh(e.target.checked) }), (0, jsx_runtime_1.jsx)("span", { className: "small", children: "Force re-download (otherwise lists older than 24 h are refreshed automatically)" })] }), meta.settings.offline_mode && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", children: "Offline mode is on: only cached lists are used." }), c.is_demo && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "info", children: ["Demonstration case: a small ", (0, jsx_runtime_1.jsx)("b", { children: "SIMULATED fictional list" }), " is screened in addition to the official lists, so the workflow can be shown offline."] })] }) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Coverage & limitations", children: (0, jsx_runtime_1.jsxs)("ul", { className: "list-plain small", children: [(0, jsx_runtime_1.jsxs)("li", { children: ["Name and alias matching only (threshold ", meta.settings.threshold, "); identifiers are then compared by the identity engine."] }), (0, jsx_runtime_1.jsxs)("li", { children: ["Unavailable sources are reported prominently. ", (0, jsx_runtime_1.jsx)("b", { children: "Zero results never mean the customer is cleared." })] }), (0, jsx_runtime_1.jsx)("li", { children: "PEP, RCA and adverse-media coverage are separate (see the respective pages) and are not comprehensive." }), (0, jsx_runtime_1.jsx)("li", { children: "Lists are downloaded only from validated official HTTPS addresses with certificate checks; downloads are hashed (SHA-256)." }), (0, jsx_runtime_1.jsx)("li", { children: "If downloads are blocked by your network, import the official XML in API Management." })] }) })] }), job && (0, jsx_runtime_1.jsx)("div", { style: { marginBottom: 14 }, children: (0, jsx_runtime_1.jsx)(ui_1.JobPanel, { job: job, onCancel: () => api_1.api.post(`/jobs/${job.id}/cancel`) }) }), !run ? (0, jsx_runtime_1.jsx)(ui_1.Card, { children: (0, jsx_runtime_1.jsx)(ui_1.Empty, { icon: (0, jsx_runtime_1.jsx)(lucide_react_1.ShieldAlert, { size: 30 }), title: "Not screened yet" }) }) : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: run.complete ? 'info' : 'bad', title: run.complete ? 'Screening complete.' : 'INCOMPLETE COVERAGE.', children: [run.summary, " ", (0, jsx_runtime_1.jsxs)("span", { className: "muted", children: ["Run ", (0, api_1.fmtDate)(run.finished_at), "."] })] }), (0, jsx_runtime_1.jsx)("div", { className: "grid g4", style: { margin: '12px 0' }, children: Object.entries(run.sources).map(([k, v]) => (0, jsx_runtime_1.jsxs)("div", { className: "card card-pad", children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("b", { children: k }), (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: (0, ui_1.sourceTone)(v.status), children: v.status })] }), (0, jsx_runtime_1.jsxs)("div", { className: "small muted", children: [v.hits ?? 0, " hit(s) \u00B7 ", v.elapsed ?? 0, "s"] }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: v.message })] }, k)) }), run.monitoring_diff && (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: run.monitoring_diff.new.length ? 'bad' : 'info', title: "Monitoring comparison:", children: [run.monitoring_diff.new.length, " new and ", run.monitoring_diff.removed.length, " removed record(s). Last successful run by source: ", Object.entries(run.monitoring_diff.baseline_runs || {}).map(([source, runId]) => source + ' #' + runId).join(', ') || 'No previous baseline', "."] }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: `Potential name matches (${run.results.length})`, pad: false, style: { marginTop: 12 }, children: run.results.length === 0 ? (0, jsx_runtime_1.jsx)(ui_1.Empty, { title: "No names above the threshold in the completed sources", children: "This is not a clearance \u2014 see coverage above." }) :
                            (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Source" }), (0, jsx_runtime_1.jsx)("th", { children: "Record" }), (0, jsx_runtime_1.jsx)("th", { children: "Listed name" }), (0, jsx_runtime_1.jsx)("th", { children: "Matched on" }), (0, jsx_runtime_1.jsx)("th", { children: "Name similarity" }), (0, jsx_runtime_1.jsx)("th", { children: "Preliminary assessment" }), (0, jsx_runtime_1.jsx)("th", {})] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: run.results.map((h) => (0, jsx_runtime_1.jsxs)("tr", { className: "clickable", onClick: () => setHit(h), children: [(0, jsx_runtime_1.jsx)("td", { children: h.simulated ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "SIMULATED" }) : (0, jsx_runtime_1.jsx)(ui_1.Badge, { children: h.source }) }), (0, jsx_runtime_1.jsx)("td", { className: "mono", children: h.uid }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)("b", { children: h.name }), (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [h.kind, " \u00B7 ", (h.programs || []).join(', ')] })] }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: h.matched_name }), (0, jsx_runtime_1.jsxs)("td", { children: [h.name_similarity.toFixed(2), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: "string similarity \u2014 not a probability" })] }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: api_1.PRELIM_TONE[h.assessment.preliminary.key], children: h.assessment.preliminary.label }) }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("button", { className: "btn sm", children: "Details" }) })] }, h.source + h.uid)) })] }) }), runs.length > 1 && (0, jsx_runtime_1.jsxs)("p", { className: "small muted", children: ["Earlier runs: ", runs.slice(1, 8).map((r) => `${(0, api_1.fmtDate)(r.finished_at)} (${r.results.length} hits, ${r.complete ? 'complete' : 'incomplete'})`).join(' · ')] })] }), hit && (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: `${hit.source_label} — ${hit.uid}`, wide: true, onClose: () => setHit(null), footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("a", { className: "btn", href: hit.search_url, target: "_blank", rel: "noopener noreferrer", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ExternalLink, { size: 14 }), "Official source page"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: async () => { try {
                                const k = await api_1.api.post(`/cases/${id}/sanctions/${run.id}/promote`, { source: hit.source, uid: hit.uid });
                                toast('Added as a candidate for analyst review', 'ok');
                                (0, App_1.go)(`match/${id}?c=${k.id}`);
                            }
                            catch (e) {
                                toast(e.message, 'bad');
                            } }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.UserPlus, { size: 15 }), "Review in Match review"] })] }), children: [(0, jsx_runtime_1.jsxs)("p", { children: [(0, jsx_runtime_1.jsx)("b", { children: hit.name }), " \u00B7 ", hit.kind, " \u00B7 matched \u201C", hit.matched_name, "\u201D \u00B7 ", hit.name_note] }), (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Attribute" }), (0, jsx_runtime_1.jsx)("th", { children: "Customer" }), (0, jsx_runtime_1.jsx)("th", { children: "List record" }), (0, jsx_runtime_1.jsx)("th", { children: "Status" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: hit.assessment.attributes.map((r) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: r.label }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: r.customer_value || '—' }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: r.candidate_values.join('; ') || '—' }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: api_1.STATUS_TONE[r.status], children: r.status }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: r.explanation })] })] }, r.key)) })] }), hit.attributes.notes && (0, jsx_runtime_1.jsx)("p", { className: "small muted", children: hit.attributes.notes[0].value })] })] });
}

},
"pages/UboCheck":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = UboCheck;
const jsx_runtime_1 = require("react/jsx-runtime");
// UBO Check — beneficial ownership, separate from company screening.
// Owners declared by the client ↔ owners on the public register; effective shares through company layers; threshold;
// sanctions screening of every owner; PEP & adverse media for people; analyst review, sign-off and a separate PDF report.
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const App_1 = require("App");
const auth_1 = require("auth");
const disclosure_1 = require("disclosure");
const ui_1 = require("ui");
const fmt = (r) => {
    if (!r)
        return 'unknown';
    const f = (x) => (Math.round(x * 100) / 100).toString();
    return Math.abs(r[1] - r[0]) < 1e-9 ? `${f(r[0])} %` : `${f(r[0])}–${f(r[1])} %`;
};
const FLAG_TONE = { ubo: 'bad', maybe: 'warn', control: 'bad', unknown: 'warn', company: 'purple', below: '' };
const CMP_TONE = (s) => s === 'Matches' ? 'ok' : s === 'Differs' ? 'bad' : s.startsWith('Register not') ? '' : 'warn';
const F_TONE = { 'Search snippet only': 'warn', 'Original opened': 'info', Verified: 'bad', 'False positive': 'ok', 'Needs review': 'warn' };
function UboCheck({ id }) {
    return id ? (0, jsx_runtime_1.jsx)(CheckView, { id: id }) : (0, jsx_runtime_1.jsx)(CheckList, {});
}
// ------------------------------------------------------------------ list
function CheckList() {
    const [list, setList] = (0, react_1.useState)(null);
    const [create, setCreate] = (0, react_1.useState)(false);
    const toast = (0, ui_1.useToast)();
    const load = () => api_1.api.get('/ubo').then(setList).catch(e => toast(e.message, 'bad'));
    (0, react_1.useEffect)(() => { load(); }, []);
    return (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "UBO Check", desc: "Beneficial ownership, separate from company screening: owners declared by the client compared with the public register, effective shares through company layers, screening of every owner, and the analyst\u2019s sign-off.", actions: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: async () => { try {
                                const c = await api_1.api.post('/ubo/demo');
                                (0, App_1.go)(`ubo/${c.id}`);
                            }
                            catch (e) {
                                toast(e.message, 'bad');
                            } }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.PlayCircle, { size: 16 }), "Load fictional demo"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: () => setCreate(true), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Plus, { size: 16 }), "New UBO check"] })] }) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { pad: false, children: !list ? (0, jsx_runtime_1.jsxs)("div", { className: "card-pad row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading\u2026"] }) : list.length === 0 ? (0, jsx_runtime_1.jsx)(ui_1.Empty, { icon: (0, jsx_runtime_1.jsx)(lucide_react_1.Users, { size: 28 }), title: "No UBO checks yet", children: "Start a new check, or load the fictional demo to see every outcome." }) :
                    (0, jsx_runtime_1.jsx)("div", { className: "table-wrap", children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Reference" }), (0, jsx_runtime_1.jsx)("th", { children: "Company" }), (0, jsx_runtime_1.jsx)("th", { children: "Jurisdiction" }), (0, jsx_runtime_1.jsx)("th", { children: "Declared" }), (0, jsx_runtime_1.jsx)("th", { children: "Register" }), (0, jsx_runtime_1.jsx)("th", { children: "Status" }), (0, jsx_runtime_1.jsx)("th", { children: "Updated" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: list.map(c => (0, jsx_runtime_1.jsxs)("tr", { className: "clickable", onClick: () => (0, App_1.go)(`ubo/${c.id}`), children: [(0, jsx_runtime_1.jsx)("td", { className: "mono", children: c.ref }), (0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)("b", { children: c.company.name }), " ", c.is_demo && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "DEMO" })] }), (0, jsx_runtime_1.jsx)("td", { children: c.company.jurisdiction || '—' }), (0, jsx_runtime_1.jsx)("td", { children: c.owners_declared }), (0, jsx_runtime_1.jsx)("td", { children: c.owners_register }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: c.status === 'Signed off' ? 'ok' : 'info', children: c.status }) }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: (0, api_1.fmtDate)(c.updated_at) })] }, c.id)) })] }) }) }), create && (0, jsx_runtime_1.jsx)(CompanyModal, { onClose: () => setCreate(false), onSaved: c => (0, App_1.go)(`ubo/${c.id}`) })] });
}
function useJurisdictions() {
    const [j, setJ] = (0, react_1.useState)([]);
    (0, react_1.useEffect)(() => { api_1.api.get('/ubo/jurisdictions').then(setJ).catch(() => setJ([])); }, []);
    return j;
}
function CompanyModal({ check, onClose, onSaved }) {
    const { cases } = (0, App_1.useApp)();
    const juris = useJurisdictions();
    const corp = cases.filter(c => c.subject_type === 'corporate');
    const [f, setF] = (0, react_1.useState)(check ? { ...check.company, threshold: check.threshold, case_id: check.case_id ?? '' } : { name: '', jurisdiction: '', registration_number: '', lei: '', threshold: 25, case_id: '', import_from_case: true });
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [found, setFound] = (0, react_1.useState)(null);
    const [finding, setFinding] = (0, react_1.useState)(false);
    const disclose = (0, disclosure_1.useDisclose)();
    const toast = (0, ui_1.useToast)();
    const find = async () => {
        const name = (f.name || '').trim();
        const did = await disclose('ubo_find', null, { name });
        if (!did)
            return;
        setFinding(true);
        try {
            setFound(await api_1.api.post('/ubo/find', { name, disclosure_id: did }));
        }
        catch (e) {
            toast(e.message, 'bad');
        }
        finally {
            setFinding(false);
        }
    };
    const pick = (r) => {
        const code = juris.some(x => x.code === r.jurisdiction) ? r.jurisdiction : f.jurisdiction;
        setF({ ...f, name: r.name || f.name, jurisdiction: code, registration_number: r.registration_number || '', lei: r.lei || f.lei || '' });
        setFound(null);
        toast('Company details filled in from ' + r.source, 'ok');
    };
    const pickCase = (v) => {
        const c = corp.find(x => String(x.id) === v);
        setF({ ...f, case_id: v, ...(c && !check ? { name: f.name || c.profile.full_name, registration_number: f.registration_number || c.profile.registration_number || '', lei: f.lei || c.profile.lei || '' } : {}) });
    };
    const save = async () => {
        setBusy(true);
        try {
            const company = { name: f.name, jurisdiction: f.jurisdiction, registration_number: f.registration_number, lei: f.lei };
            const case_id = f.case_id === '' ? null : Number(f.case_id);
            const c = check ? await api_1.api.put(`/ubo/${check.id}`, { company, threshold: f.threshold, case_id })
                : await api_1.api.post('/ubo', { company, threshold: f.threshold, case_id, import_from_case: f.import_from_case });
            onSaved(c);
            onClose();
        }
        catch (e) {
            toast(e.message, 'bad');
        }
        finally {
            setBusy(false);
        }
    };
    const j = juris.find(x => x.code === f.jurisdiction);
    return (0, jsx_runtime_1.jsxs)(ui_1.Modal, { wide: true, title: check ? 'Company and threshold' : 'New UBO check', onClose: onClose, footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: onClose, children: "Cancel" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", disabled: busy || !f.name, onClick: save, children: [busy ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : null, check ? 'Save' : 'Create'] })] }), children: [found && (0, jsx_runtime_1.jsxs)("div", { style: { marginBottom: 12 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "row small", style: { marginBottom: 6 }, children: [(0, jsx_runtime_1.jsxs)("b", { children: ["Results for \u201C", found.query, "\u201D"] }), Object.entries(found.sources).map(([k, v]) => (0, jsx_runtime_1.jsxs)(ui_1.Badge, { tone: v.status === 'Completed' ? 'ok' : v.status === 'Not configured' ? '' : 'warn', title: v.message, children: [k, ": ", v.status] }, k)), (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => setFound(null), children: "Close" })] }), Object.values(found.sources).filter((v) => v.status !== 'Completed').map((v, i) => (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: v.message }, i)), found.results.length === 0 ? (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: "No company found with this name. Check the spelling, or choose the country and enter the number yourself." }) :
                        (0, jsx_runtime_1.jsx)("div", { className: "table-wrap", style: { maxHeight: 300, overflow: 'auto' }, children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Company" }), (0, jsx_runtime_1.jsx)("th", { children: "Country" }), (0, jsx_runtime_1.jsx)("th", { children: "Number" }), (0, jsx_runtime_1.jsx)("th", { children: "LEI" }), (0, jsx_runtime_1.jsx)("th", { children: "Status" }), (0, jsx_runtime_1.jsx)("th", { children: "Source" }), (0, jsx_runtime_1.jsx)("th", {})] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: found.results.map((r, i) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)("b", { children: r.name }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: r.address })] }), (0, jsx_runtime_1.jsx)("td", { children: r.jurisdiction || '—' }), (0, jsx_runtime_1.jsx)("td", { className: "mono small", children: r.registration_number || '—' }), (0, jsx_runtime_1.jsx)("td", { className: "mono tiny", children: r.lei || '—' }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: r.status || '—' }), (0, jsx_runtime_1.jsxs)("td", { className: "tiny", children: [r.source, r.url && (0, jsx_runtime_1.jsx)("div", { children: (0, jsx_runtime_1.jsx)("a", { href: r.url, target: "_blank", rel: "noopener noreferrer", children: "open" }) })] }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("button", { className: "btn sm primary", onClick: () => pick(r), children: "Use this" }) })] }, i)) })] }) }), (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", style: { marginTop: 4 }, children: "Check that you picked the right company (number, address, status). GLEIF lists only companies that hold an LEI." })] }), (0, jsx_runtime_1.jsxs)("div", { className: "grid cols-2", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Company legal name", required: true, hint: "Only the name is needed: press Find by name to fill in the country, number and LEI from the registers.", children: (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", children: [(0, jsx_runtime_1.jsx)("input", { className: "input", value: f.name, onChange: e => setF({ ...f, name: e.target.value }), onKeyDown: e => { if (e.key === 'Enter' && f.name.trim().length >= 2)
                                        find(); } }), (0, jsx_runtime_1.jsxs)("button", { className: "btn", disabled: finding || (f.name || '').trim().length < 2, onClick: find, title: "Search Companies House (UK) and the GLEIF LEI index (worldwide) by name", children: [finding ? (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}) : (0, jsx_runtime_1.jsx)(lucide_react_1.Search, { size: 15 }), "Find by name"] })] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Country of registration", hint: j ? (j.api ? `Owners read automatically from the ${j.api} (free key).` : j.registry ? `No free official API — one-click manual search: ${j.registry}.` : 'No verified registry address — manual search.') : undefined, children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: f.jurisdiction || '', onChange: e => setF({ ...f, jurisdiction: e.target.value }), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "\u2014 choose \u2014" }), juris.map(x => (0, jsx_runtime_1.jsx)("option", { value: x.code, children: x.name }, x.code))] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Registration number", hint: "UK: the 8-character company number (e.g. 01234567, SC123456).", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.registration_number || '', onChange: e => setF({ ...f, registration_number: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "LEI (optional)", hint: "Used for GLEIF parent-company records.", children: (0, jsx_runtime_1.jsx)("input", { className: "input mono", value: f.lei || '', onChange: e => setF({ ...f, lei: e.target.value }) }) }), (0, jsx_runtime_1.jsxs)(ui_1.Field, { label: "UBO threshold", hint: "Owners at or above this effective share are flagged as UBOs. Persons with other control are flagged too.", children: [(0, jsx_runtime_1.jsxs)("select", { className: "input", value: [25, 10].includes(Number(f.threshold)) ? String(f.threshold) : 'custom', onChange: e => setF({ ...f, threshold: e.target.value === 'custom' ? 20 : Number(e.target.value) }), children: [(0, jsx_runtime_1.jsx)("option", { value: "25", children: "25 %" }), (0, jsx_runtime_1.jsx)("option", { value: "10", children: "10 % (enhanced due diligence)" }), (0, jsx_runtime_1.jsx)("option", { value: "custom", children: "Other\u2026" })] }), ![25, 10].includes(Number(f.threshold)) && (0, jsx_runtime_1.jsx)("input", { className: "input", style: { marginTop: 6 }, type: "number", min: 1, max: 100, value: f.threshold, onChange: e => setF({ ...f, threshold: e.target.value }) })] }), (0, jsx_runtime_1.jsxs)(ui_1.Field, { label: "Linked company case (optional)", hint: "The UBO check stays separate; the link only connects the two.", children: [(0, jsx_runtime_1.jsxs)("select", { className: "input", value: f.case_id, onChange: e => pickCase(e.target.value), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "\u2014 not linked \u2014" }), corp.map(c => (0, jsx_runtime_1.jsxs)("option", { value: c.id, children: [c.ref, " \u2014 ", c.profile.full_name] }, c.id))] }), !check && f.case_id !== '' && (0, jsx_runtime_1.jsxs)("label", { className: "row small", style: { marginTop: 6 }, children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: f.import_from_case, onChange: e => setF({ ...f, import_from_case: e.target.checked }) }), "Import the owners listed in that case as \u201Cdeclared\u201D"] })] })] })] });
}
// ------------------------------------------------------------------ one check
function CheckView({ id }) {
    const [c, setC] = (0, react_1.useState)(null);
    const [job, setJob] = (0, react_1.useState)(null);
    const [edit, setEdit] = (0, react_1.useState)(false);
    const [owner, setOwner] = (0, react_1.useState)(null); // declared owner being added/edited
    const [regOwner, setRegOwner] = (0, react_1.useState)(false); // owner found on a register by manual search
    const { auth } = (0, auth_1.useAuth)();
    const disclose = (0, disclosure_1.useDisclose)();
    const toast = (0, ui_1.useToast)();
    const load = (0, react_1.useCallback)(() => api_1.api.get(`/ubo/${id}`).then(setC).catch(e => toast(e.message, 'bad')), [id, toast]);
    (0, react_1.useEffect)(() => { load(); }, [load]);
    if (!c)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading\u2026"] });
    const locked = c.status === 'Signed off';
    const act = async (p, ok) => { try {
        const r = await p;
        if (r && r.id === c.id && r.analysis)
            setC(r);
        else
            await load();
        if (ok)
            toast(ok, 'ok');
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    const runJob = async (path, action, params = {}, body = {}) => {
        try {
            let did = null;
            if (action) {
                did = await disclose(action, null, params);
                if (!did)
                    return;
            }
            const j = await api_1.api.post(path, { ...body, ...(did ? { disclosure_id: did } : {}) });
            setJob(j);
            const done = await (0, api_1.waitJob)(j.id, setJob);
            if (done.status === 'failed')
                toast(done.error || 'Failed', 'bad');
            await load();
        }
        catch (e) {
            toast(e.message, 'bad');
        }
    };
    const byD = Object.fromEntries(c.declared.map((o) => [o.id, o]));
    const reg = c.registry;
    const findingsOf = (k) => c.findings.filter((f) => f.party === k);
    return (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: (0, jsx_runtime_1.jsxs)("span", { className: "row", children: ["UBO Check ", (0, jsx_runtime_1.jsx)("span", { className: "mono muted", style: { fontSize: '0.7em' }, children: c.ref }), " ", c.is_demo && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "DEMO \u2014 FICTIONAL" })] }), desc: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("b", { children: c.company.name }), " \u00B7 ", c.company.jurisdiction || 'country not set', c.company.registration_number ? ` · no. ${c.company.registration_number}` : '', " \u00B7 threshold ", fmt([c.threshold, c.threshold]), c.case_id ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u00B7 linked case ", (0, jsx_runtime_1.jsxs)("a", { href: `#/case/${c.case_id}`, children: ["#", c.case_id] })] }) : '', " \u00B7 ", (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: locked ? 'ok' : 'info', children: c.status })] }), actions: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: () => (0, App_1.go)('ubo'), children: "All UBO checks" }), !locked && (0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: () => setEdit(true), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Pencil, { size: 15 }), "Company & threshold"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: () => (0, api_1.download)(`/ubo/${c.id}/report.pdf`, `${c.ref}_UBO_report.pdf`).catch(e => toast(e.message, 'bad')), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.FileDown, { size: 15 }), "UBO report (PDF)"] }), (0, auth_1.roleAtLeast)(auth.user, 'Admin') && (0, jsx_runtime_1.jsx)("button", { className: "btn danger", onClick: () => { if (confirm(`Delete ${c.ref}? The audit trail keeps the record of the check.`))
                                act(api_1.api.del(`/ubo/${c.id}`)).then(() => (0, App_1.go)('ubo')); }, children: (0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 15 }) })] }) }), c.completeness.complete ? (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "ok", title: "All sources checked and every owner screened.", children: "The conclusion remains the analyst\u2019s decision." }) :
                (0, jsx_runtime_1.jsx)(NextSteps, { c: c, locked: locked, onFind: () => setEdit(true), onAddOwner: () => setOwner({ kind: 'person', name: '', share: '' }), onRegister: () => runJob(`/ubo/${c.id}/registry`, c.registry_plan.length ? 'ubo_registry' : null, { check_id: c.id }), onSanctions: () => runJob(`/ubo/${c.id}/sanctions`, 'ubo_sanctions', { check_id: c.id }), onResearch: () => runJob(`/ubo/${c.id}/research`, 'ubo_research', { check_id: c.id, sources: null }) }), job && (0, jsx_runtime_1.jsx)("div", { style: { margin: '12px 0' }, children: (0, jsx_runtime_1.jsx)(ui_1.JobPanel, { job: job, onCancel: () => api_1.api.post(`/jobs/${job.id}/cancel`) }) }), (0, jsx_runtime_1.jsxs)("div", { className: "grid", style: { marginTop: 14 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Card, { title: "1. Owners declared by the client", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.User, { size: 16 }), pad: false, actions: !locked && (0, jsx_runtime_1.jsxs)("span", { className: "row", children: [c.case_id && (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: () => act(api_1.api.post(`/ubo/${c.id}/import-from-case`), 'Owners imported from the case'), children: "Import from case" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm primary", onClick: () => setOwner({ kind: 'person', name: '', share: '' }), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Plus, { size: 13 }), "Add owner"] })] }), children: c.declared.length === 0 ? (0, jsx_runtime_1.jsx)("div", { className: "card-pad muted small", children: "Enter the owners from the client\u2019s documents (structure chart, register of members, UBO declaration). Add companies too, then the people behind them (\u201Cholds through\u201D)." }) :
                            (0, jsx_runtime_1.jsx)("div", { className: "table-wrap", children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl ubo-tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Owner" }), (0, jsx_runtime_1.jsx)("th", { children: "Type" }), (0, jsx_runtime_1.jsx)("th", { children: "Share" }), (0, jsx_runtime_1.jsx)("th", { children: "Holds through" }), (0, jsx_runtime_1.jsx)("th", { children: "Born / registered" }), (0, jsx_runtime_1.jsx)("th", { children: "Nationality" }), (0, jsx_runtime_1.jsx)("th", { children: "Control" }), (0, jsx_runtime_1.jsx)("th", { children: "Source" }), (0, jsx_runtime_1.jsx)("th", {})] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: c.declared.map((o) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("b", { children: o.name }) }), (0, jsx_runtime_1.jsx)("td", { children: o.kind === 'company' ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "Company" }) : 'Person' }), (0, jsx_runtime_1.jsx)("td", { children: o.share != null ? `${o.share} %` : '—' }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: o.parent ? byD[o.parent]?.name : 'Directly' }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: o.kind === 'person' ? o.dob || '—' : `${o.jurisdiction || ''} ${o.registration_number || ''}` }), (0, jsx_runtime_1.jsx)("td", { children: o.nationality || '—' }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: o.control || '—' }), (0, jsx_runtime_1.jsx)("td", { className: "tiny muted", children: o.source }), (0, jsx_runtime_1.jsx)("td", { className: "row nowrap", children: !locked && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn sm icon", title: "Edit", onClick: () => setOwner(o), children: (0, jsx_runtime_1.jsx)(lucide_react_1.Pencil, { size: 13 }) }), (0, jsx_runtime_1.jsx)("button", { className: "btn sm icon", title: "Remove", onClick: () => act(api_1.api.del(`/ubo/${c.id}/owners/${o.id}`)), children: (0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 13 }) })] }) })] }, o.id)) })] }) }) }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "2. Owners on the public register", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.Landmark, { size: 16 }), pad: false, actions: !locked && (0, jsx_runtime_1.jsxs)("span", { className: "row", children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => setRegOwner(true), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Plus, { size: 13 }), "Add owner found by manual search"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm primary", onClick: () => runJob(`/ubo/${c.id}/registry`, c.registry_plan.length ? 'ubo_registry' : null, { check_id: c.id }), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Search, { size: 13 }), "Check the register"] })] }), children: [(0, jsx_runtime_1.jsx)("div", { className: "card-pad small", children: c.registry_plan.length ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["Sent: only ", c.registry_plan.map((p) => `${p.data[0].field} to ${p.source}`).join(' and '), " (you confirm first)."] }) :
                                    c.is_demo ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["Demonstration: the register is ", (0, jsx_runtime_1.jsx)("b", { children: "SIMULATED" }), " \u2014 nothing is sent."] }) :
                                        !c.company.jurisdiction ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["Country not set yet \u2014 open ", (0, jsx_runtime_1.jsx)("b", { children: "Company & threshold" }), " and press ", (0, jsx_runtime_1.jsx)("b", { children: "Find by name" }), " (only the name is needed)."] }) :
                                            c.company.jurisdiction === 'GB' ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["UK company number missing \u2014 open ", (0, jsx_runtime_1.jsx)("b", { children: "Company & threshold" }), " and press ", (0, jsx_runtime_1.jsx)("b", { children: "Find by name" }), "."] }) :
                                                (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["No register with a free official API applies to this company \u2014 the check gives you the official registry link for a manual search", c.company.lei ? '' : ' (add the LEI via Find by name to also read GLEIF parent companies)', "."] }) }), reg && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("div", { className: "table-wrap", children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Source" }), (0, jsx_runtime_1.jsx)("th", { children: "Status" }), (0, jsx_runtime_1.jsx)("th", { children: "Retrieved" }), (0, jsx_runtime_1.jsx)("th", { children: "Detail" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: Object.entries(reg.sources || {}).map(([k, v]) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("b", { children: k }) }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: v.status.startsWith('Completed') ? 'ok' : v.status === 'Manual search' ? 'info' : 'warn', children: v.status }) }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: v.retrieved_at ? (v.retrieved_at === 'SIMULATED' ? 'SIMULATED' : (0, api_1.fmtDate)(v.retrieved_at)) : '—' }), (0, jsx_runtime_1.jsxs)("td", { className: "small", children: [v.message, v.url && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u00B7 ", (0, jsx_runtime_1.jsx)("a", { href: v.url, target: "_blank", rel: "noopener noreferrer", children: "register page" })] }), (v.links || []).map((l) => (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("a", { href: l.url, target: "_blank", rel: "noopener noreferrer", children: l.label }), " ", (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: l.status === 'verified' ? 'ok' : 'warn', children: l.status === 'verified' ? 'address verified' : l.status === 'to_verify' ? 'address to verify' : l.status }), " ", (0, jsx_runtime_1.jsx)("span", { className: "tiny muted", children: "Manual search" })] }, l.url))] })] }, k)) })] }) }), (reg.statements || []).map((s, i) => (0, jsx_runtime_1.jsxs)("div", { className: "card-pad tiny", children: [(0, jsx_runtime_1.jsx)(lucide_react_1.AlertTriangle, { size: 12 }), " Register statement (", s.company, "): ", s.statement] }, i)), reg.owners.length > 0 && (0, jsx_runtime_1.jsx)("div", { className: "table-wrap", children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl ubo-tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Owner on the register" }), (0, jsx_runtime_1.jsx)("th", { children: "Type" }), (0, jsx_runtime_1.jsx)("th", { children: "Share (band)" }), (0, jsx_runtime_1.jsx)("th", { children: "Control" }), (0, jsx_runtime_1.jsx)("th", { children: "Born" }), (0, jsx_runtime_1.jsx)("th", { children: "Nationality" }), (0, jsx_runtime_1.jsx)("th", { children: "Source" }), (0, jsx_runtime_1.jsx)("th", {})] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: reg.owners.map((o) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)("b", { children: o.name }), o.parent && (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: ["through ", reg.owners.find((x) => x.rid === o.parent)?.name] }), o.layer_note && (0, jsx_runtime_1.jsx)("div", { className: "tiny", style: { color: 'var(--warn)' }, children: o.layer_note })] }), (0, jsx_runtime_1.jsx)("td", { children: o.kind === 'company' ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "Company" }) : 'Person' }), (0, jsx_runtime_1.jsx)("td", { children: fmt(o.share) }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: (o.control || []).join('; ') || '—' }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: o.dob || '—' }), (0, jsx_runtime_1.jsx)("td", { children: o.nationality || '—' }), (0, jsx_runtime_1.jsxs)("td", { className: "tiny muted", children: [o.source, o.url && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" \u00B7 ", (0, jsx_runtime_1.jsx)("a", { href: o.url, target: "_blank", rel: "noopener noreferrer", children: "open" })] })] }), (0, jsx_runtime_1.jsx)("td", { children: !locked && String(o.rid).startsWith('m:') && (0, jsx_runtime_1.jsx)("button", { className: "btn sm icon", title: "Remove", onClick: () => act(api_1.api.del(`/ubo/${c.id}/register-owners/${encodeURIComponent(o.rid)}`)), children: (0, jsx_runtime_1.jsx)(lucide_react_1.Trash2, { size: 13 }) }) })] }, o.rid)) })] }) })] })] }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "3. Comparison and effective ownership", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.Building2, { size: 16 }), pad: false, children: [c.analysis.length === 0 ? (0, jsx_runtime_1.jsx)("div", { className: "card-pad muted small", children: "Owners appear here once declared or found on the register." }) :
                                (0, jsx_runtime_1.jsx)("div", { className: "table-wrap", children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl ubo-tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Owner" }), (0, jsx_runtime_1.jsx)("th", { children: "Declared" }), (0, jsx_runtime_1.jsx)("th", { children: "Register" }), (0, jsx_runtime_1.jsx)("th", { children: "Comparison" }), (0, jsx_runtime_1.jsxs)("th", { children: ["Threshold (", fmt([c.threshold, c.threshold]), ")"] })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: c.analysis.map((r) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)("b", { children: r.name }), " ", r.kind === 'company' && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "Company" }), r.register_name && r.register_name !== r.name && (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: ["register: ", r.register_name] }), r.layers > 0 && (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [r.layers, " company layer(s) above"] })] }), (0, jsx_runtime_1.jsx)("td", { children: fmt(r.effective_declared) }), (0, jsx_runtime_1.jsx)("td", { children: fmt(r.effective_register) }), (0, jsx_runtime_1.jsxs)("td", { style: { maxWidth: 420 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: CMP_TONE(r.status) + ' wrap', children: r.status }), r.differences.map((x, i) => (0, jsx_runtime_1.jsxs)("div", { className: "small", style: { color: 'var(--bad)' }, children: ["\u2022 ", x] }, i)), r.notes.map((x, i) => (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: ["\u2022 ", x] }, i))] }), (0, jsx_runtime_1.jsx)("td", { style: { maxWidth: 300 }, children: (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: FLAG_TONE[r.flag.key] + ' wrap', children: r.flag.label }) })] }, r.key)) })] }) }), (0, jsx_runtime_1.jsx)("div", { className: "card-pad tiny muted", children: "Effective share = share in the company checked, multiplied through every company layer. Register shares are ranges because registers record bands (e.g. 25\u201350 %)." })] }), (0, jsx_runtime_1.jsxs)(ui_1.Card, { title: "4. Screen each owner", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.ShieldAlert, { size: 16 }), pad: false, actions: !locked && c.analysis.length > 0 && (0, jsx_runtime_1.jsxs)("span", { className: "row", children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn sm primary", onClick: () => runJob(`/ubo/${c.id}/sanctions`, 'ubo_sanctions', { check_id: c.id }), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ShieldAlert, { size: 13 }), "Sanctions lists \u2014 all owners"] }), (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => runJob(`/ubo/${c.id}/research`, 'ubo_research', { check_id: c.id, sources: null }), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Search, { size: 13 }), "PEP & adverse media \u2014 people"] })] }), children: [(0, jsx_runtime_1.jsx)("div", { className: "card-pad tiny muted", children: "Sanctions: every owner (people and companies) is compared with the official lists on the server \u2014 nothing about them is sent. PEP & adverse media: only the people\u2019s names are sent, after you confirm. No result never means \u201Cclear\u201D." }), c.analysis.map((r) => {
                                const s = c.screening[r.key], rs = c.research[r.key], rv = c.reviews[r.key], fs = findingsOf(r.key);
                                return (0, jsx_runtime_1.jsxs)("div", { className: "card-pad", style: { borderTop: '1px solid var(--border)' }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", style: { justifyContent: 'space-between' }, children: [(0, jsx_runtime_1.jsx)("b", { children: r.name }), (0, jsx_runtime_1.jsxs)("span", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: (!s ? 'warn' : !s.complete ? 'warn' : s.hits ? 'bad' : 'info') + ' wrap', children: !s ? 'Sanctions: not screened' : !s.complete ? `Sanctions: INCOMPLETE (${s.incomplete.join(', ')})` : s.hits ? `Sanctions: ${s.hits} possible match(es)` : 'Sanctions: no list hits — not a clearance' }), r.kind === 'person' && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: (!rs ? 'warn' : rs.failed.length ? 'warn' : 'info') + ' wrap', children: !rs ? 'PEP / media: not run' : rs.failed.length ? `PEP / media: INCOMPLETE (${rs.failed.length} source(s))` : `PEP / media: ${rs.leads} lead(s)` })] })] }), s && (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [s.summary, " \u00B7 ", (0, api_1.fmtDate)(s.at), " by ", s.by] }), fs.length > 0 && (0, jsx_runtime_1.jsx)("div", { className: "table-wrap", style: { marginTop: 6 }, children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Finding" }), (0, jsx_runtime_1.jsx)("th", { children: "Source" }), (0, jsx_runtime_1.jsx)("th", { children: "Retrieved" }), (0, jsx_runtime_1.jsx)("th", { children: "Snippet" }), (0, jsx_runtime_1.jsx)("th", { children: "Status (analyst)" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: fs.map((f) => (0, jsx_runtime_1.jsx)(FindingRow, { f: f, statuses: c.finding_statuses, locked: locked, onSave: (status, note) => act(api_1.api.put(`/ubo/${c.id}/findings/${f.id}`, { status, note }), 'Saved') }, f.id)) })] }) }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginTop: 8 }, children: [(0, jsx_runtime_1.jsx)("span", { className: "small", children: "Analyst review of this owner:" }), (0, jsx_runtime_1.jsx)("select", { className: "input sm", disabled: locked, value: rv?.status || 'Not reviewed', onChange: e => act(api_1.api.put(`/ubo/${c.id}/reviews/${encodeURIComponent(r.key)}`, { status: e.target.value, note: rv?.note || '' }), 'Saved'), children: c.owner_reviews.map((x) => (0, jsx_runtime_1.jsx)("option", { children: x }, x)) }), (0, jsx_runtime_1.jsx)("input", { className: "input sm", style: { flex: 1, minWidth: 200 }, disabled: locked, placeholder: "Note (e.g. passport copy seen, register extract obtained)", defaultValue: rv?.note || '', onBlur: e => { if ((rv?.note || '') !== e.target.value)
                                                        act(api_1.api.put(`/ubo/${c.id}/reviews/${encodeURIComponent(r.key)}`, { status: rv?.status || 'Not reviewed', note: e.target.value }), 'Saved'); } }), rv && (0, jsx_runtime_1.jsxs)("span", { className: "tiny muted", children: [rv.by, ", ", (0, api_1.fmtDate)(rv.at)] })] })] }, r.key);
                            })] }), (0, jsx_runtime_1.jsx)(SignOff, { c: c, onDone: setC })] }), edit && (0, jsx_runtime_1.jsx)(CompanyModal, { check: c, onClose: () => setEdit(false), onSaved: setC }), owner && (0, jsx_runtime_1.jsx)(OwnerModal, { check: c, owner: owner, onClose: () => setOwner(null), onSaved: setC }), regOwner && (0, jsx_runtime_1.jsx)(OwnerModal, { check: c, owner: { kind: 'person', name: '', share: '' }, register: true, onClose: () => setRegOwner(false), onSaved: setC })] });
}
// What to do next, with one button per step. The check stays INCOMPLETE until every point is resolved.
function NextSteps({ c, locked, onFind, onAddOwner, onRegister, onSanctions, onResearch }) {
    const comp = c.company;
    const identified = !!(comp.lei || comp.registration_number);
    const steps = [
        { done: identified && !!comp.jurisdiction, text: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["Identify the company on the register (country, registration number, LEI) \u2014 ", (0, jsx_runtime_1.jsx)("b", { children: "only the name is needed" }), "."] }),
            action: (0, jsx_runtime_1.jsxs)("button", { className: "btn sm primary", onClick: onFind, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Search, { size: 13 }), "Find by name"] }) },
        { done: !!c.registry, text: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: ["Check the public register", comp.jurisdiction && comp.jurisdiction !== 'GB' ? ' (for this country: GLEIF parents if there is an LEI, plus the official registry link for a manual search)' : '', "."] }),
            action: (0, jsx_runtime_1.jsxs)("button", { className: "btn sm primary", onClick: onRegister, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Landmark, { size: 13 }), "Check the register"] }) },
        { done: c.declared.length > 0, text: (0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: "Enter the owners the client declared (from the structure chart / UBO declaration)." }),
            action: (0, jsx_runtime_1.jsxs)("button", { className: "btn sm primary", onClick: onAddOwner, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Plus, { size: 13 }), "Add owner"] }) },
        { done: c.analysis.length > 0 && c.analysis.every((r) => c.screening[r.key]), text: (0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: "Screen every owner against the sanctions lists." }),
            action: c.analysis.length > 0 ? (0, jsx_runtime_1.jsxs)("button", { className: "btn sm primary", onClick: onSanctions, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ShieldAlert, { size: 13 }), "Screen owners"] }) : undefined },
        { done: c.analysis.filter((r) => r.kind === 'person').length > 0 && c.analysis.filter((r) => r.kind === 'person').every((r) => c.research[r.key]),
            text: (0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: "PEP and adverse-media research for the people." }),
            action: c.analysis.some((r) => r.kind === 'person') ? (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: onResearch, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Search, { size: 13 }), "Run research"] }) : undefined },
    ];
    const todo = steps.filter(x => !x.done);
    const fresh = !c.registry && c.declared.length === 0;
    return (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: fresh ? 'info' : 'warn', title: fresh ? 'Next steps — this new check is INCOMPLETE until they are done' : `INCOMPLETE — ${c.completeness.reasons.length} open point(s)`, children: [!locked && (0, jsx_runtime_1.jsx)("ol", { className: "small", style: { margin: '6px 0', paddingLeft: 18 }, children: steps.map((x, i) => (0, jsx_runtime_1.jsx)("li", { style: { marginBottom: 6, opacity: x.done ? 0.55 : 1 }, children: (0, jsx_runtime_1.jsxs)("span", { className: "row", children: [x.done ? (0, jsx_runtime_1.jsx)(lucide_react_1.CheckCircle2, { size: 14, color: "var(--ok)" }) : null, (0, jsx_runtime_1.jsx)("span", { style: { textDecoration: x.done ? 'line-through' : 'none' }, children: x.text }), !x.done && x.action] }) }, i)) }), todo.length === 0 && (0, jsx_runtime_1.jsx)("div", { className: "small", children: "All steps started \u2014 remaining open points:" }), (0, jsx_runtime_1.jsxs)("details", { children: [(0, jsx_runtime_1.jsxs)("summary", { className: "small", children: ["Show every open point (", c.completeness.reasons.length, ")"] }), (0, jsx_runtime_1.jsx)("ul", { className: "small", children: c.completeness.reasons.map((r, i) => (0, jsx_runtime_1.jsx)("li", { children: r }, i)) })] })] });
}
function FindingRow({ f, statuses, locked, onSave }) {
    const [st, setSt] = (0, react_1.useState)(f.status);
    const [note, setNote] = (0, react_1.useState)(f.note || '');
    const dirty = st !== f.status || note !== (f.note || '');
    return (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsxs)("td", { className: "small", children: [f.simulated && (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "purple", children: "SIMULATED" }), " ", (0, jsx_runtime_1.jsx)("b", { children: f.title }), f.kind === 'sanctions' && (0, jsx_runtime_1.jsx)("div", { children: (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "bad", children: "sanctions list" }) })] }), (0, jsx_runtime_1.jsxs)("td", { className: "small", children: [f.source, f.url ? (0, jsx_runtime_1.jsx)("div", { children: (0, jsx_runtime_1.jsx)("a", { href: f.url, target: "_blank", rel: "noopener noreferrer", children: "open original" }) }) : f.simulated && (0, jsx_runtime_1.jsx)("div", { className: "tiny muted", children: "No real source \u2014 fictional demonstration list" })] }), (0, jsx_runtime_1.jsx)("td", { className: "tiny", children: f.retrieved_at && f.retrieved_at !== 'n/a' ? (0, api_1.fmtDate)(f.retrieved_at) : '—' }), (0, jsx_runtime_1.jsx)("td", { className: "tiny", style: { maxWidth: 360 }, children: f.snippet }), (0, jsx_runtime_1.jsxs)("td", { style: { minWidth: 230 }, children: [(0, jsx_runtime_1.jsx)("select", { className: "input sm", disabled: locked, value: st, onChange: e => setSt(e.target.value), children: statuses.map(x => (0, jsx_runtime_1.jsx)("option", { children: x }, x)) }), (0, jsx_runtime_1.jsx)("input", { className: "input sm", style: { width: '100%', marginTop: 4 }, disabled: locked, placeholder: "Reason (required for Verified / False positive)", value: note, onChange: e => setNote(e.target.value) }), dirty && !locked && (0, jsx_runtime_1.jsx)("button", { className: "btn sm primary", style: { marginTop: 4 }, onClick: () => onSave(st, note), children: "Save" }), f.reviewed_by && (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", children: [(0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: F_TONE[f.status], children: f.status }), " ", f.reviewed_by, ", ", (0, api_1.fmtDate)(f.reviewed_at)] })] })] });
}
function OwnerModal({ check, owner, register, onClose, onSaved }) {
    const [f, setF] = (0, react_1.useState)({ ...owner });
    const [busy, setBusy] = (0, react_1.useState)(false);
    const toast = (0, ui_1.useToast)();
    const companies = register ? (check.registry?.owners || []).filter((o) => o.kind === 'company').map((o) => ({ id: o.rid, name: o.name }))
        : check.declared.filter((o) => o.kind === 'company' && o.id !== owner.id).map((o) => ({ id: o.id, name: o.name }));
    const save = async () => {
        setBusy(true);
        try {
            const c = register ? await api_1.api.post(`/ubo/${check.id}/register-owners`, f)
                : owner.id ? await api_1.api.put(`/ubo/${check.id}/owners/${owner.id}`, f) : await api_1.api.post(`/ubo/${check.id}/owners`, f);
            onSaved(c);
            onClose();
        }
        catch (e) {
            toast(e.message, 'bad');
        }
        finally {
            setBusy(false);
        }
    };
    const person = f.kind !== 'company';
    return (0, jsx_runtime_1.jsxs)(ui_1.Modal, { title: register ? 'Owner found on the register (manual search)' : owner.id ? 'Edit declared owner' : 'Add declared owner', onClose: onClose, wide: true, footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: onClose, children: "Cancel" }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", disabled: busy || !f.name, onClick: save, children: [busy && (0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), "Save"] })] }), children: [register && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "info", title: "Register without an API", children: "Enter the owner exactly as the official registry shows it, and say where you found it (registry name and link)." }), (0, jsx_runtime_1.jsxs)("div", { className: "grid cols-2", children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Type", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: f.kind, onChange: e => setF({ ...f, kind: e.target.value }), children: [(0, jsx_runtime_1.jsx)("option", { value: "person", children: "Person" }), (0, jsx_runtime_1.jsx)("option", { value: "company", children: "Company" })] }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: person ? 'Full name' : 'Company name', required: true, children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.name, onChange: e => setF({ ...f, name: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Share held (%)", hint: "Of the company it holds directly. Leave empty if unknown.", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "number", min: 0, max: 100, step: "any", value: f.share ?? '', onChange: e => setF({ ...f, share: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Holds through", hint: "Choose the company it owns, if not the checked company directly.", children: (0, jsx_runtime_1.jsxs)("select", { className: "input", value: f.parent || '', onChange: e => setF({ ...f, parent: e.target.value || null }), children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "Directly (the checked company)" }), companies.map((o) => (0, jsx_runtime_1.jsx)("option", { value: o.id, children: o.name }, o.id))] }) }), person ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Date of birth", hint: "YYYY-MM-DD, MM/YYYY or YYYY", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.dob || '', onChange: e => setF({ ...f, dob: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Nationality", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.nationality || '', onChange: e => setF({ ...f, nationality: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Country of residence", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.residence || '', onChange: e => setF({ ...f, residence: e.target.value }) }) })] }) : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Country of registration", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.jurisdiction || '', placeholder: "e.g. MH, CY, GB", onChange: e => setF({ ...f, jurisdiction: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Registration number", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.registration_number || '', onChange: e => setF({ ...f, registration_number: e.target.value }) }) })] }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Voting rights (%)", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "number", min: 0, max: 100, step: "any", value: f.votes ?? '', onChange: e => setF({ ...f, votes: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Other control", hint: "e.g. right to appoint directors, significant influence, trustee", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.control || '', onChange: e => setF({ ...f, control: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: register ? 'Where found (registry and link)' : 'Source', required: register, children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.source || '', placeholder: register ? 'e.g. https://… certificate of shareholders' : 'e.g. UBO declaration form, 12 Nov', onChange: e => setF({ ...f, source: e.target.value }) }) })] })] });
}
function SignOff({ c, onDone }) {
    const [conclusion, setConclusion] = (0, react_1.useState)(c.conclusions[0]);
    const [rationale, setRationale] = (0, react_1.useState)('');
    const [reason, setReason] = (0, react_1.useState)('');
    const toast = (0, ui_1.useToast)();
    const so = c.signoff;
    return (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "5. Conclusion and sign-off", icon: (0, jsx_runtime_1.jsx)(lucide_react_1.CheckCircle2, { size: 16 }), children: so ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: so.complete ? 'ok' : 'warn', title: so.conclusion, children: [so.rationale, (0, jsx_runtime_1.jsxs)("div", { className: "tiny muted", style: { marginTop: 6 }, children: ["Signed off by ", so.by, ", ", (0, api_1.fmtDate)(so.at), !so.complete && ` — while INCOMPLETE (${so.incomplete_reasons.length} open point(s), listed in the report)`] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { marginTop: 10 }, children: [(0, jsx_runtime_1.jsx)("input", { className: "input", style: { flex: 1 }, placeholder: "Reason for re-opening (e.g. new structure chart received)", value: reason, onChange: e => setReason(e.target.value) }), (0, jsx_runtime_1.jsxs)("button", { className: "btn", onClick: async () => { try {
                                onDone(await api_1.api.post(`/ubo/${c.id}/reopen`, { reason }));
                                setReason('');
                            }
                            catch (e) {
                                toast(e.message, 'bad');
                            } }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.RotateCcw, { size: 14 }), "Re-open"] })] })] }) : (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [c.open_sanctions_findings > 0 && (0, jsx_runtime_1.jsx)(ui_1.Alert, { tone: "warn", title: `${c.open_sanctions_findings} sanctions-list finding(s) still open`, children: "Mark each one Verified or False positive (with a reason) before signing off." }), !c.completeness.complete && (0, jsx_runtime_1.jsx)("div", { className: "small muted", style: { marginBottom: 8 }, children: "You can sign off an incomplete check; the report then states that it was signed off while INCOMPLETE and lists every open point." }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Conclusion", children: (0, jsx_runtime_1.jsx)("select", { className: "input", value: conclusion, onChange: e => setConclusion(e.target.value), children: c.conclusions.map((x) => (0, jsx_runtime_1.jsx)("option", { children: x }, x)) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Rationale", hint: "At least 20 characters: what you verified, which documents, how differences were resolved.", children: (0, jsx_runtime_1.jsx)("textarea", { className: "input", value: rationale, onChange: e => setRationale(e.target.value) }) }), (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", disabled: c.open_sanctions_findings > 0 || rationale.trim().length < 20, onClick: async () => { try {
                        onDone(await api_1.api.post(`/ubo/${c.id}/signoff`, { conclusion, rationale }));
                        toast('UBO check signed off', 'ok');
                    }
                    catch (e) {
                        toast(e.message, 'bad');
                    } }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.CheckCircle2, { size: 15 }), "Sign off"] }), (0, jsx_runtime_1.jsxs)("span", { className: "tiny muted", style: { marginLeft: 10 }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Download, { size: 11 }), " The PDF report can be downloaded at any time (top right)."] })] }) });
}

},
"pages/Users":function(require,exports,module){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = Users;
const jsx_runtime_1 = require("react/jsx-runtime");
// Web version — Admin: user accounts, roles, MFA status, lockouts and active sessions.
const react_1 = require("react");
const lucide_react_1 = require("lucide-react");
const api_1 = require("api");
const ui_1 = require("ui");
const auth_1 = require("auth");
const ROLES = ['Analyst', 'Reviewer', 'Admin'];
const ROLE_HELP = {
    Analyst: 'Cases, screening, research, evidence, reports, regulatory inbox.',
    Reviewer: 'Everything an Analyst can do, plus four-eyes approvals and the audit trail.',
    Admin: 'Everything, plus users, settings, API keys, security and diagnostics.',
};
function Users() {
    const toast = (0, ui_1.useToast)();
    const { auth } = (0, auth_1.useAuth)();
    const [d, setD] = (0, react_1.useState)(null);
    const [add, setAdd] = (0, react_1.useState)(false);
    const [f, setF] = (0, react_1.useState)({ username: '', display_name: '', role: 'Analyst', password: '' });
    const [reset, setReset] = (0, react_1.useState)(null);
    const [tmp, setTmp] = (0, react_1.useState)('');
    const load = () => api_1.api.get('/admin/users').then(setD).catch(e => toast(e.message, 'bad'));
    (0, react_1.useEffect)(() => { load(); }, []);
    const patch = async (u, body, ok) => { try {
        await api_1.api.patch(`/admin/users/${u.id}`, body);
        toast(ok, 'ok');
        load();
    }
    catch (e) {
        toast(e.message, 'bad');
    } };
    if (!d)
        return (0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)(ui_1.Spinner, {}), " Loading\u2026"] });
    return (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(ui_1.PageHead, { title: "Users & Access", desc: "Accounts for the web version. Passwords are stored only as scrypt hashes; two-factor secrets are encrypted. Every change is in the audit trail.", actions: (0, jsx_runtime_1.jsxs)("button", { className: "btn primary", onClick: () => setAdd(true), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.UserPlus, { size: 16 }), "Add user"] }) }), (0, jsx_runtime_1.jsx)("div", { className: "grid g3", style: { marginBottom: 14 }, children: ROLES.map(r => (0, jsx_runtime_1.jsxs)(ui_1.Card, { children: [(0, jsx_runtime_1.jsx)("b", { children: r }), (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: ROLE_HELP[r] })] }, r)) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: "Accounts", pad: false, children: (0, jsx_runtime_1.jsx)("div", { className: "table-wrap", children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "User" }), (0, jsx_runtime_1.jsx)("th", { children: "Role" }), (0, jsx_runtime_1.jsx)("th", { children: "Two-factor" }), (0, jsx_runtime_1.jsx)("th", { children: "Status" }), (0, jsx_runtime_1.jsx)("th", { children: "Last sign-in" }), (0, jsx_runtime_1.jsx)("th", { children: "Actions" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: d.users.map((u) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsxs)("td", { children: [(0, jsx_runtime_1.jsx)("b", { children: u.username }), (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: u.display_name })] }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)("select", { className: "input sm", value: u.role, disabled: u.username === auth.user?.username, onChange: e => patch(u, { role: e.target.value }, 'Role changed'), "aria-label": `Role of ${u.username}`, children: ROLES.map(r => (0, jsx_runtime_1.jsx)("option", { children: r }, r)) }) }), (0, jsx_runtime_1.jsx)("td", { children: u.mfa_enabled ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "ok", children: "On" }) : (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: d.require_mfa ? 'bad' : '', children: "Off" }) }), (0, jsx_runtime_1.jsx)("td", { children: !u.active ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "bad", children: "Deactivated" }) : u.locked_until && new Date(u.locked_until) > new Date() ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "warn", children: "Locked" }) : u.must_change_pw ? (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "info", children: "Temporary password" }) : (0, jsx_runtime_1.jsx)(ui_1.Badge, { tone: "ok", children: "Active" }) }), (0, jsx_runtime_1.jsx)("td", { className: "small", children: u.last_login ? (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, api_1.fmtDate)(u.last_login), (0, jsx_runtime_1.jsx)("div", { className: "muted mono", children: u.last_login_ip })] }) : 'never' }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { gap: 4 }, children: [(0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => { setReset(u); setTmp(''); }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.KeyRound, { size: 13 }), "Reset password"] }), u.mfa_enabled && (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => patch(u, { reset_mfa: true }, 'Two-factor reset — the user sets it up again'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.ShieldOff, { size: 13 }), "Reset 2FA"] }), u.locked_until && (0, jsx_runtime_1.jsxs)("button", { className: "btn sm", onClick: () => patch(u, { unlock: true }, 'Unlocked'), children: [(0, jsx_runtime_1.jsx)(lucide_react_1.LockOpen, { size: 13 }), "Unlock"] }), u.username !== auth.user?.username && (0, jsx_runtime_1.jsx)("button", { className: `btn sm ${u.active ? 'danger' : ''}`, onClick: () => patch(u, { active: !u.active }, u.active ? 'Deactivated — sessions ended' : 'Reactivated'), children: u.active ? 'Deactivate' : 'Reactivate' })] }) })] }, u.id)) })] }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Card, { title: `Signed in now (${d.sessions.length})`, pad: false, style: { marginTop: 14 }, children: (0, jsx_runtime_1.jsx)("div", { className: "table-wrap", children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "User" }), (0, jsx_runtime_1.jsx)("th", { children: "IP address" }), (0, jsx_runtime_1.jsx)("th", { children: "Signed in" }), (0, jsx_runtime_1.jsx)("th", { children: "Last activity" }), (0, jsx_runtime_1.jsx)("th", { children: "Browser" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: d.sessions.map((s, i) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: s.user }), (0, jsx_runtime_1.jsx)("td", { className: "mono", children: s.ip }), (0, jsx_runtime_1.jsx)("td", { children: (0, api_1.fmtDate)(s.created) }), (0, jsx_runtime_1.jsx)("td", { children: (0, api_1.fmtDate)(s.last_seen) }), (0, jsx_runtime_1.jsx)("td", { className: "small muted", children: s.user_agent })] }, i)) })] }) }) }), (0, jsx_runtime_1.jsxs)(ui_1.Alert, { tone: "info", title: "Server policy (set in the server\u2019s .env file)", children: ["Sessions end after ", d.idle_minutes, " minutes without activity and after ", d.max_hours, " hours in any case. Two-factor authentication is ", d.require_mfa ? (0, jsx_runtime_1.jsx)("b", { children: "required for everyone" }) : 'optional (AML_REQUIRE_MFA=true makes it mandatory)', ". Five wrong attempts lock an account for 15 minutes."] }), add && (0, jsx_runtime_1.jsx)(ui_1.Modal, { title: "Add user", onClose: () => setAdd(false), footer: (0, jsx_runtime_1.jsx)("button", { className: "btn primary", disabled: !f.username || !f.password, onClick: async () => {
                        try {
                            await api_1.api.post('/admin/users', f);
                            toast(`${f.username} created — they choose their own password at first sign-in`, 'ok');
                            setAdd(false);
                            setF({ username: '', display_name: '', role: 'Analyst', password: '' });
                            load();
                        }
                        catch (e) {
                            toast(e.message, 'bad');
                        }
                    }, children: "Create" }), children: (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 10 }, children: [(0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Username", hint: "3\u201364 letters, digits, . _ - or @", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.username, onChange: e => setF({ ...f, username: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Full name", children: (0, jsx_runtime_1.jsx)("input", { className: "input", value: f.display_name, onChange: e => setF({ ...f, display_name: e.target.value }) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Role", hint: ROLE_HELP[f.role], children: (0, jsx_runtime_1.jsx)("select", { className: "input", value: f.role, onChange: e => setF({ ...f, role: e.target.value }), children: ROLES.map(r => (0, jsx_runtime_1.jsx)("option", { children: r }, r)) }) }), (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Temporary password", hint: "At least 12 characters. Give it to the person through a separate channel; they must change it at first sign-in.", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "password", autoComplete: "new-password", value: f.password, onChange: e => setF({ ...f, password: e.target.value }) }) })] }) }), reset && (0, jsx_runtime_1.jsx)(ui_1.Modal, { title: `Reset password — ${reset.username}`, onClose: () => setReset(null), footer: (0, jsx_runtime_1.jsx)("button", { className: "btn primary", disabled: tmp.length < 12, onClick: async () => { await patch(reset, { reset_password: tmp }, 'Password reset — their sessions were ended'); setReset(null); }, children: "Reset" }), children: (0, jsx_runtime_1.jsx)(ui_1.Field, { label: "Temporary password", hint: "They must change it at the next sign-in. Their open sessions end now.", children: (0, jsx_runtime_1.jsx)("input", { className: "input", type: "password", autoComplete: "new-password", value: tmp, onChange: e => setTmp(e.target.value) }) }) })] });
}

},
"ui":function(require,exports,module){
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.sourceTone = exports.useToast = exports.RISK_TONE = exports.caseStatus = exports.STATUS = exports.cx = void 0;
exports.Badge = Badge;
exports.StatusBadge = StatusBadge;
exports.Alert = Alert;
exports.Card = Card;
exports.PageHead = PageHead;
exports.Field = Field;
exports.Empty = Empty;
exports.Spinner = Spinner;
exports.Modal = Modal;
exports.ToastProvider = ToastProvider;
exports.DataTable = DataTable;
exports.Tabs = Tabs;
exports.JobPanel = JobPanel;
exports.useSplit = useSplit;
exports.Confirm = Confirm;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const lucide_react_1 = require("lucide-react");
const cx = (...a) => a.filter(Boolean).join(' ');
exports.cx = cx;
function Badge({ tone = '', children, title }) {
    return (0, jsx_runtime_1.jsx)("span", { className: (0, exports.cx)('badge', tone), title: title, children: children });
}
exports.STATUS = {
    not_started: { label: 'Not started', tone: '', Icon: lucide_react_1.Circle, help: 'Nothing has been done yet.' },
    in_progress: { label: 'In progress', tone: 'info', Icon: lucide_react_1.CircleDot, help: 'Work has started.' },
    attention: { label: 'Needs you', tone: 'warn', Icon: lucide_react_1.AlertTriangle, help: 'Waiting for your action.' },
    risk: { label: 'Risk / overdue', tone: 'bad', Icon: lucide_react_1.XCircle, help: 'A real risk, a failure or a missed target.' },
    done: { label: 'Done', tone: 'ok', Icon: lucide_react_1.CheckCircle2, help: 'Completed by a person.' },
};
function StatusBadge({ status, children, title }) {
    const st = exports.STATUS[status] || exports.STATUS.not_started;
    const Icon = st.Icon;
    return (0, jsx_runtime_1.jsxs)("span", { className: (0, exports.cx)('badge', st.tone), title: title || st.help, children: [(0, jsx_runtime_1.jsx)(Icon, { size: 12, "aria-hidden": true }), children ?? st.label] });
}
// Case status → one of the five statuses.
const caseStatus = (s) => s === 'Closed' ? 'done' : s === 'Escalated' ? 'risk' : s === 'Awaiting information' ? 'attention' : s === 'In review' ? 'in_progress' : 'not_started';
exports.caseStatus = caseStatus;
exports.RISK_TONE = { High: 'bad', Medium: 'warn', Low: 'info' };
function Alert({ tone = 'info', children, title }) {
    const Icon = tone === 'bad' ? lucide_react_1.XCircle : tone === 'warn' ? lucide_react_1.AlertTriangle : tone === 'ok' ? lucide_react_1.CheckCircle2 : lucide_react_1.Info;
    return (0, jsx_runtime_1.jsxs)("div", { className: (0, exports.cx)('alert', tone), role: tone === 'bad' ? 'alert' : 'status', children: [(0, jsx_runtime_1.jsx)(Icon, { size: 16 }), (0, jsx_runtime_1.jsxs)("div", { children: [title && (0, jsx_runtime_1.jsxs)("b", { children: [title, " "] }), children] })] });
}
function Card({ title, icon, actions, children, pad = true, className, style }) {
    return (0, jsx_runtime_1.jsxs)("section", { className: (0, exports.cx)('card', className), style: style, children: [title && (0, jsx_runtime_1.jsxs)("div", { className: "card-head", children: [(0, jsx_runtime_1.jsxs)("h3", { children: [icon, title] }), (0, jsx_runtime_1.jsx)("div", { className: "row", children: actions })] }), (0, jsx_runtime_1.jsx)("div", { className: pad ? 'card-pad' : '', children: children })] });
}
function PageHead({ title, desc, actions }) {
    return (0, jsx_runtime_1.jsxs)("div", { className: "page-head", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h1", { children: title }), desc && (0, jsx_runtime_1.jsx)("p", { children: desc })] }), (0, jsx_runtime_1.jsx)("div", { className: "row", children: actions })] });
}
function Field({ label, hint, required, children, style }) {
    const generated = react_1.default.useId();
    const control = react_1.default.isValidElement(children) && typeof children.type === 'string' && ['input', 'textarea', 'select'].includes(children.type) ? children : null;
    const id = control?.props.id || generated;
    return (0, jsx_runtime_1.jsxs)("div", { className: (0, exports.cx)('field', required && 'req'), style: style, children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: control ? id : undefined, children: label }), control ? react_1.default.cloneElement(control, { id, 'aria-describedby': hint ? id + '-hint' : control.props['aria-describedby'] }) : children, hint && (0, jsx_runtime_1.jsx)("span", { className: "hint", id: id + '-hint', children: hint })] });
}
function Empty({ icon, title, children }) {
    return (0, jsx_runtime_1.jsxs)("div", { className: "empty", children: [icon, (0, jsx_runtime_1.jsx)("b", { children: title }), children && (0, jsx_runtime_1.jsx)("div", { className: "small", children: children })] });
}
function Spinner({ size = 16 }) { return (0, jsx_runtime_1.jsx)(lucide_react_1.Loader2, { size: size, className: "spin" }); }
function Modal({ title, children, footer, onClose, wide }) {
    const box = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => {
        const prev = document.activeElement;
        if (!box.current?.contains(prev))
            box.current?.focus();
        return () => { if (prev.isConnected)
            prev.focus(); };
    }, []);
    (0, react_1.useEffect)(() => {
        const h = (e) => {
            const dialogs = document.querySelectorAll('.modal[role=dialog]');
            if (dialogs[dialogs.length - 1] !== box.current || !box.current)
                return;
            if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
            }
            if (e.key === 'Tab') {
                const targets = Array.from(box.current.querySelectorAll('a[href],button,input,textarea,select,summary,[tabindex="0"]')).filter(t => t.offsetParent !== null && !t.matches(':disabled'));
                const start = targets[0], end = targets[targets.length - 1];
                if (document.activeElement === box.current || document.activeElement === (e.shiftKey ? start : end)) {
                    e.preventDefault();
                    (e.shiftKey ? end : start)?.focus();
                }
            }
        };
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    }, [onClose]);
    return (0, jsx_runtime_1.jsx)("div", { className: "overlay", onMouseDown: e => { if (e.target === e.currentTarget)
            onClose(); }, children: (0, jsx_runtime_1.jsxs)("div", { ref: box, tabIndex: -1, className: (0, exports.cx)('modal', wide && 'wide'), role: "dialog", "aria-modal": "true", "aria-label": title, children: [(0, jsx_runtime_1.jsxs)("div", { className: "modal-head row", children: [(0, jsx_runtime_1.jsx)("h2", { children: title }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), (0, jsx_runtime_1.jsx)("button", { className: "btn ghost icon", onClick: onClose, "aria-label": "Close", children: (0, jsx_runtime_1.jsx)(lucide_react_1.X, { size: 18 }) })] }), (0, jsx_runtime_1.jsx)("div", { className: "modal-body", children: children }), footer && (0, jsx_runtime_1.jsx)("div", { className: "modal-foot", children: footer })] }) });
}
const ToastCtx = (0, react_1.createContext)(() => { });
function ToastProvider({ children }) {
    const [items, setItems] = (0, react_1.useState)([]);
    const push = (0, react_1.useCallback)((text, tone) => {
        const id = Date.now() + Math.random();
        setItems(x => [...x, { id, text, tone }]);
        setTimeout(() => setItems(x => x.filter(t => t.id !== id)), tone === 'bad' ? 8000 : 4000);
    }, []);
    return (0, jsx_runtime_1.jsxs)(ToastCtx.Provider, { value: push, children: [children, (0, jsx_runtime_1.jsx)("div", { className: "toasts", "aria-live": "polite", children: items.map(t => (0, jsx_runtime_1.jsxs)("div", { className: (0, exports.cx)('toast', t.tone), children: [t.tone === 'bad' ? (0, jsx_runtime_1.jsx)(lucide_react_1.XCircle, { size: 16 }) : (0, jsx_runtime_1.jsx)(lucide_react_1.CheckCircle2, { size: 16 }), (0, jsx_runtime_1.jsx)("span", { children: t.text })] }, t.id)) })] });
}
const useToast = () => (0, react_1.useContext)(ToastCtx);
exports.useToast = useToast;
function DataTable({ rows, cols, onRow, search = true, placeholder = 'Search…', selected, empty = 'No records', maxHeight, toolbar }) {
    const [q, setQ] = (0, react_1.useState)('');
    const [sort, setSort] = (0, react_1.useState)(null);
    const view = (0, react_1.useMemo)(() => {
        let r = rows;
        if (q.trim()) {
            const t = q.toLowerCase();
            r = r.filter(x => JSON.stringify(x).toLowerCase().includes(t));
        }
        if (sort) {
            const c = cols.find(c => c.key === sort.key);
            const f = c?.sort || ((x) => String(x[sort.key] ?? ''));
            r = [...r].sort((a, b) => { const A = f(a), B = f(b); return (A < B ? -1 : A > B ? 1 : 0) * sort.dir; });
        }
        return r;
    }, [rows, q, sort, cols]);
    return (0, jsx_runtime_1.jsxs)("div", { className: "col", style: { gap: 0 }, children: [(search || toolbar) && (0, jsx_runtime_1.jsxs)("div", { className: "row", style: { padding: '10px 12px', borderBottom: '1px solid var(--border)' }, children: [search && (0, jsx_runtime_1.jsxs)("div", { className: "row nowrap", style: { flex: 1, minWidth: 220, maxWidth: 380, position: 'relative' }, children: [(0, jsx_runtime_1.jsx)(lucide_react_1.Search, { size: 15, style: { position: 'absolute', left: 9, color: 'var(--faint)' } }), (0, jsx_runtime_1.jsx)("input", { className: "input", style: { paddingLeft: 30 }, placeholder: placeholder, value: q, onChange: e => setQ(e.target.value), "aria-label": "Filter table" })] }), (0, jsx_runtime_1.jsxs)("span", { className: "small muted", children: [view.length, " of ", rows.length] }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), toolbar] }), (0, jsx_runtime_1.jsx)("div", { className: "table-wrap", style: { maxHeight }, children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsx)("tr", { children: cols.map(c => (0, jsx_runtime_1.jsx)("th", { style: { width: c.width }, className: "sortable", onClick: () => setSort(s => s?.key === c.key ? { key: c.key, dir: (s.dir * -1) } : { key: c.key, dir: 1 }), children: (0, jsx_runtime_1.jsxs)("span", { className: "row nowrap", style: { gap: 4 }, children: [c.label, sort?.key === c.key && (sort.dir === 1 ? (0, jsx_runtime_1.jsx)(lucide_react_1.ArrowUp, { size: 12 }) : (0, jsx_runtime_1.jsx)(lucide_react_1.ArrowDown, { size: 12 }))] }) }, c.key)) }) }), (0, jsx_runtime_1.jsxs)("tbody", { children: [view.map((r, i) => (0, jsx_runtime_1.jsx)("tr", { className: (0, exports.cx)(onRow && 'clickable', selected !== undefined && r.id === selected && 'selected'), onClick: () => onRow?.(r), children: cols.map(c => (0, jsx_runtime_1.jsx)("td", { children: c.render ? c.render(r) : String(r[c.key] ?? '') }, c.key)) }, r.id ?? i)), !view.length && (0, jsx_runtime_1.jsx)("tr", { children: (0, jsx_runtime_1.jsx)("td", { colSpan: cols.length, children: (0, jsx_runtime_1.jsx)("div", { className: "empty", children: empty }) }) })] })] }) })] });
}
function Tabs({ tabs, value, onChange }) {
    return (0, jsx_runtime_1.jsx)("div", { className: "tabs", role: "tablist", children: tabs.map(t => (0, jsx_runtime_1.jsx)("button", { role: "tab", "aria-selected": value === t.key, className: (0, exports.cx)('tab', value === t.key && 'active'), onClick: () => onChange(t.key), children: t.label }, t.key)) });
}
function JobPanel({ job, onCancel }) {
    if (!job)
        return null;
    const running = ['queued', 'running'].includes(job.status);
    return (0, jsx_runtime_1.jsxs)("div", { className: "card card-pad col", style: { gap: 10 }, children: [(0, jsx_runtime_1.jsxs)("div", { className: "row", children: [(0, jsx_runtime_1.jsx)("b", { children: job.label }), (0, jsx_runtime_1.jsxs)(Badge, { tone: job.status === 'completed' ? 'ok' : job.status === 'failed' ? 'bad' : job.status === 'cancelled' ? 'warn' : 'info', children: [running && (0, jsx_runtime_1.jsx)(Spinner, { size: 12 }), job.status] }), (0, jsx_runtime_1.jsxs)("span", { className: "muted small", children: [job.elapsed, "s"] }), (0, jsx_runtime_1.jsx)("span", { className: "spacer" }), running && onCancel && (0, jsx_runtime_1.jsx)("button", { className: "btn sm", onClick: onCancel, disabled: job.cancel_requested, children: job.cancel_requested ? 'Cancelling…' : 'Cancel' })] }), running && (0, jsx_runtime_1.jsx)("div", { className: "progress", children: (0, jsx_runtime_1.jsx)("div", { style: { width: `${Math.max(4, job.progress)}%` } }) }), job.message && (0, jsx_runtime_1.jsx)("div", { className: "small muted", children: job.message }), job.sources?.length > 0 && (0, jsx_runtime_1.jsx)("div", { className: "table-wrap", style: { maxHeight: 260 }, children: (0, jsx_runtime_1.jsxs)("table", { className: "tbl", children: [(0, jsx_runtime_1.jsx)("thead", { children: (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("th", { children: "Source" }), (0, jsx_runtime_1.jsx)("th", { children: "Status" }), (0, jsx_runtime_1.jsx)("th", { children: "Results" }), (0, jsx_runtime_1.jsx)("th", { children: "Time" }), (0, jsx_runtime_1.jsx)("th", { children: "Detail" })] }) }), (0, jsx_runtime_1.jsx)("tbody", { children: job.sources.map((s) => (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: s.name }), (0, jsx_runtime_1.jsx)("td", { children: (0, jsx_runtime_1.jsx)(Badge, { tone: (0, exports.sourceTone)(s.status), children: s.status }) }), (0, jsx_runtime_1.jsx)("td", { children: s.results ?? s.hits ?? '' }), (0, jsx_runtime_1.jsxs)("td", { className: "muted", children: [s.elapsed, "s"] }), (0, jsx_runtime_1.jsx)("td", { className: "small muted", children: s.detail })] }, s.name)) })] }) }), job.error && (0, jsx_runtime_1.jsx)(Alert, { tone: "bad", title: "Failed.", children: job.error })] });
}
const sourceTone = (s = '') => /^(Completed|OK|Ready)/.test(s) ? 'ok' : /Unavailable|Error|Failed/.test(s) ? 'bad' : /Partial|Deferred|Skipped|Cancel|cached|SIMULATED/.test(s) ? 'warn' : 'info';
exports.sourceTone = sourceTone;
function useSplit(key, initial, min = 200, max = 900) {
    const [w, setW] = (0, react_1.useState)(() => Number(localStorage.getItem('split:' + key)) || initial);
    const drag = (0, react_1.useRef)(null);
    const [dragging, setDragging] = (0, react_1.useState)(false);
    const onDown = (e, invert = false) => {
        e.preventDefault();
        drag.current = { x: e.clientX, w };
        setDragging(true);
        const move = (ev) => { if (!drag.current)
            return; const d = (ev.clientX - drag.current.x) * (invert ? -1 : 1); setW(Math.min(max, Math.max(min, drag.current.w + d))); };
        const up = () => { drag.current = null; setDragging(false); window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
        window.addEventListener('mousemove', move);
        window.addEventListener('mouseup', up);
    };
    (0, react_1.useEffect)(() => { localStorage.setItem('split:' + key, String(w)); }, [key, w]);
    return { w, onDown, dragging };
}
function Confirm({ title, children, confirmLabel = 'Confirm', danger, onConfirm, onClose, disabled }) {
    return (0, jsx_runtime_1.jsx)(Modal, { title: title, onClose: onClose, footer: (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { className: "btn", onClick: onClose, children: "Cancel" }), (0, jsx_runtime_1.jsx)("button", { className: (0, exports.cx)('btn', danger ? 'danger' : 'primary'), onClick: onConfirm, disabled: disabled, children: confirmLabel })] }), children: children });
}

}};
function __load(key){if(Object.hasOwn(__loaded,key))return __loaded[key];const m={exports:{}};__loaded[key]=m.exports;__files[key](__load,m.exports,m);return m.exports} __load("main");