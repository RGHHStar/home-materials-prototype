// Only used in the authenticated reply dialog. The local demo has its own sample replies.
(() => {
  'use strict';
  const labels = {
    zh: {
      reload:'刷新记录', older:'更早的记录', reading:'正在读取邮件记录…',
      unavailable:'无法核对发信状态，请刷新记录。', disabled:'发信服务未启用，当前只可查看记录。',
      attempts:'已尝试 {n} / 3 次', limit:'已达到重试上限，请先核对发件箱。',
      blocked:'有回复待确认。请先核对发送记录，再刷新状态。',
      retry:'重试这封邮件', pending:'发送待发邮件',
      confirm:'确认向原收件人发送记录中的邮件？编辑框中的新内容不会一起发送。',
      smtp_auth_failed:'邮箱验证失败，请检查发信服务配置。', smtp_rejected:'邮件服务拒绝了这封邮件。',
      smtp_unavailable:'暂时无法连接邮件服务。', invalid_message:'邮件格式不符合要求。',
      mail_not_configured:'发信服务尚未配置。', updated:'最新状态', thread:'邮件记录'
    },
    en: {
      reload:'Refresh history', older:'Older messages', reading:'Loading email history…',
      unavailable:'Could not verify the sending status. Refresh the history.', disabled:'Sending is disabled. History is read-only.',
      attempts:'Attempts: {n} / 3', limit:'Attempt limit reached. Check the Sent folder.',
      blocked:'A reply is awaiting confirmation. Check the Sent folder and refresh the history.',
      retry:'Retry this message', pending:'Send queued message',
      confirm:'Send the saved message to the original recipient? Changes in the editor will not be included.',
      smtp_auth_failed:'Mailbox authentication failed. Check the sender configuration.', smtp_rejected:'The mail service rejected this message.',
      smtp_unavailable:'The mail service was unavailable.', invalid_message:'The message format is invalid.',
      mail_not_configured:'The sender is not configured.', updated:'Last update', thread:'Email history'
    }
  };
  function create({api,onChange,onRetry,node,t}){
    let revision=0,feedbackId=null,history=null,loading=false,failed=false;
    const word=key=>labels[document.documentElement.lang.startsWith('zh')?'zh':'en'][key];
    function reset(){
      revision++;feedbackId=null;history=null;loading=false;failed=false;
    }
    function open(id){
      reset();feedbackId=id;return refresh();
    }
    async function refresh(more=false){
      if(!feedbackId)return;
      const version=++revision;
      const params=new URLSearchParams({id:feedbackId});
      if(more&&history?.nextCursor)params.set('before',history.nextCursor);
      loading=true;failed=false;onChange();
      try{
        const data=await api('feedback/mail?'+params);
        if(version!==revision)return;
        if(!Array.isArray(data.items)||typeof data.blocked!=='boolean')throw Error('invalid_mail_history');
        if(more)data.items=[...history.items,...data.items];
        history=data;
      }catch{
        if(version===revision)failed=true;
      }finally{
        if(version===revision){loading=false;onChange()}
      }
    }
    function ready(){return !!history&&!loading&&!failed}
    function render(container,busy,writable){
      const scroll=container.scrollTop;
      container.hidden=false;
      container.replaceChildren();
      const button=(label,fn,css='secondary')=>{
        const b=node('button',css,label);b.type='button';b.disabled=busy||loading;
        b.addEventListener('click',fn);return b;
      };
      const header=node('div','mail-heading');
      header.append(node('h3','',word('thread')+(history?' · '+history.total:'')),
        button(word('reload'),()=>refresh(),'text-button'));
      container.append(header);
      if(loading||failed)container.append(node('p','mail-note',word(loading?'reading':'unavailable')));
      if(!history)return;
      if(!writable)container.append(node('p','mail-note',word('disabled')));
      if(history.blocked)container.append(node('p','mail-note',word('blocked')));
      if(!history.hasAck)container.append(node('p','',t('noAck')));
      const locale=document.documentElement.lang.startsWith('zh')?'zh-CN':'en-CA';
      for(const mail of history.items){
        const article=node('article','mail-entry');
        const state={pending:'pendingMail',sending:'sendingMail',accepted:'acceptedMail',failed:'failedMail',unknown:'unknownMail'}[mail.status];
        const head=node('div','mail-entry-head');
        head.append(node('strong','',t(mail.kind==='ack'?'ack':'manualMail')),
          node('time','',new Date(mail.created_at*1000).toLocaleString(locale)));
        const line=node('p','mail-state',t(state));line.dataset.state=mail.status;
        article.append(head,line);
        if(mail.status==='failed'&&word(mail.error_code))article.append(node('p','',word(mail.error_code)));
        const meta=node('p','mail-meta-note',word('attempts').replace('{n}',String(mail.attempts)));
        if(mail.updated_at!==mail.created_at)meta.append(' · '+word('updated')+' '+new Date(mail.updated_at*1000).toLocaleString(locale));
        article.append(meta,node('p','mail-body',mail.body));
        if(mail.status==='failed'&&mail.attempts>=3)article.append(node('p','mail-note',word('limit')));
        if(['pending','failed'].includes(mail.status)&&mail.attempts<3){
          const retry=button(word(mail.status==='pending'?'pending':'retry'),()=>{
            if(ready()&&confirm(word('confirm')))onRetry(mail.id);
          });
          retry.disabled=retry.disabled||!writable||!ready()||
            (mail.status==='failed'&&mail.kind==='reply'&&history.blocked);
          article.append(retry);
        }
        container.append(article);
      }
      if(history.nextCursor)container.append(button(word('older'),()=>refresh(true)));
      container.scrollTop=scroll;
    }
    function failedDraft(text){
      const last=history?.items.find(item=>item.kind==='reply');
      return !!last&&last.status==='failed'&&last.body===text;
    }
    return {open,refresh,reset,render,failedDraft,canSend:()=>ready()&&!history.blocked};
  }
  window.EverDwellMailHistory=Object.freeze({create});
})();
