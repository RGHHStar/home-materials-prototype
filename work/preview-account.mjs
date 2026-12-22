// Served only by the loopback preview. No real credentials, email or external calls.
export function createClient(){
 const $=id=>document.getElementById(id);
 let listener,session;
 const note=document.createElement('p');
 note.className='auth-status';
 note.textContent='Local demo only · demo@example.invalid · 123456 · No email is sent.';
 $('auth-form').before(note);
 $('auth-email').value='demo@example.invalid';
 $('auth-email').readOnly=true;
 $('auth-google').hidden=true;
 document.querySelector('.auth-divider').hidden=true;
 document.querySelector('.auth-school-note').hidden=true;
 return {auth:{
  onAuthStateChange(cb){listener=cb},
  async getSession(){return {data:{session}}},
  async getUser(){return {data:{user:session?.user}}},
  async signInWithOtp(){return {error:null}},
  async verifyOtp({token}){
   if(token!=='123456')return {error:{code:'otp_expired'}};
   session={user:{id:'00000000-0000-4000-8000-000000000001',email:'demo@example.invalid'},access_token:'local-demo'};
   listener('SIGNED_IN',session);
   return {error:null};
  },
  async signOut(){
   session=null;listener('SIGNED_OUT',null);
   setTimeout(()=>{$('auth-email').value='demo@example.invalid'},0);
   return {error:null};
  }
 }};
}
