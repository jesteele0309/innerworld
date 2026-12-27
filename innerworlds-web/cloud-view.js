import {passwordLogin} from './cloud.js';

export function loginPanel(linked){
 return `<section class="login-box">
  <h2>${linked?'Set or reset your password':'Sign in'}</h2>
  <p>${linked?'Add a login to this artist key. To reset a password, use the same email.':'New here? Create an account below, then add a password. Forgot it? Link with your saved artist key first.'}</p>
  <form id="artist-login">
   <div><label for="login-email">Email</label>
   <input id="login-email" type="email" autocomplete="username" maxlength="254" required></div>
   <div><label for="login-password">${linked?'New password':'Password'}</label>
   <input id="login-password" type="password" autocomplete="${linked?'new':'current'}-password" minlength="15" maxlength="256" placeholder="15 or more characters" required></div>
   <button class="primary">${linked?'Save login':'Sign in'}</button>
  </form>
  <p class="hint">Email is a sign-in name only. We don’t verify it or send reset links. Keep your recovery key safe. Changing your password leaves linked devices connected.</p>
  <div id="login-status" class="learn-state" role="status"></div>
 </section>`;
}

export function cloudPanel(link,manager,data){
 const other=manager.collision;
 return `<section class="cloud-box">
  <h2>Private Studio</h2>
  <p role="status" data-cloud-status></p>
  ${other?`<p>On this device · ${data.projects.length} saved works<br>In the cloud · ${Number(other.count)} saved works · ${new Date(Number(other.at)).toLocaleString()}</p>
   <p>Choosing a Studio replaces the other version, including drafts, references and Folio.</p>
   <div class="row wrap"><button class="primary" data-account="use-cloud">Use cloud Studio</button>
   <button class="soft" data-account="use-device">Use this Studio</button></div>`:''}
  <p>Sync your canvas, drafts, edits, Folio, references, moodboards, bookmarks, Signature studies, saved visual language, validation scorecards and creative preferences. Images and text are encrypted on this device before upload. Up to 64 MiB encrypted per account.</p>
  <p>Journals, private notes, reflections, feelings, birth details, local color models and provider keys stay here. Anything you type into prompts or include in artwork will sync.</p>
  ${link.vault?`<div class="row wrap"><button class="soft" data-account="disable-cloud">Turn off Studio sync</button></div>
    <p>Turning off sync or signing out restores the workspace from before you enabled it. Saved private notes on synced work can reopen only in this browser. Your cloud Studio remains available when you reconnect.</p>`:
    '<button class="primary" data-account="enable-cloud">Enable Studio sync</button>'}
 </section>`;
}

export function connectLogin(el,manager,link){
 const form=el.querySelector('#artist-login'),status=el.querySelector('#login-status');
 form.onsubmit=async e=>{
  e.preventDefault();
  const button=form.querySelector('button');
  if(button.disabled||manager.busy){status.textContent='Wait for sync to finish and try again.';return}
  button.disabled=true;status.textContent=link?'Saving login…':'Signing in…';
  const password=form.querySelector('#login-password');
  try{
   const code=await passwordLogin(form.querySelector('#login-email').value,password.value,link?.code);
   if(!form.isConnected)return;
   if(link)status.textContent='Login saved. Use your email and password on your next device.';
   else if(!await manager.run('join',code))status.textContent=manager.statusText();
  }catch(error){
   status.textContent=error.constructor===Error?error.message:'Unable to connect. Try again.';
  }finally{password.value='';button.disabled=false}
 };
}
