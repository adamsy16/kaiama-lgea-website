(function(){
  "use strict";
  const client=window.supabase.createClient("https://qjimylgggzriddpflrlv.supabase.co","sb_publishable_tmJV1CklTlh3eTAlZxta8w_8QhJyGAr",{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  const $=id=>document.getElementById(id);
  const roles={super_admin:"Super Admin",lgea_administrator:"LGEA Administrator",education_officer:"Education Officer",data_reporting_officer:"Data/Reporting Officer",auditor:"Auditor"};
  const allowed=Object.keys(roles);
  let reportData=null,periods=[];
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const number=v=>Number(v||0).toLocaleString("en-NG");
  function message(text,error){$("analyticsMessage").textContent=text;$("analyticsMessage").className="analytics-message "+(error?"error":"success");$("analyticsMessage").hidden=false;}
  function barRows(target,items){
    const max=Math.max(1,...items.map(x=>x.value));
    $(target).innerHTML=items.length?items.map(x=>'<div class="analytics-bar-row"><div><span>'+esc(x.label)+'</span><strong>'+number(x.value)+'</strong></div><div class="analytics-bar-track"><i style="width:'+Math.max(0,Math.min(100,x.value/max*100))+'%"></i></div></div>').join(""):'<p class="analytics-empty">No verified records available.</p>';
  }
  function statRows(target,items){
    $(target).innerHTML=items.map(x=>'<div class="analytics-stat-row"><span>'+esc(x.label)+'</span><strong>'+(typeof x.value==="number"?number(x.value):esc(x.value))+'</strong></div>').join("");
  }
  function selectedPeriod(){
    const key=$("periodFilter").value;
    return periods.find(p=>p.key===key)||periods[0]||null;
  }
  function render(){
    if(!reportData)return;
    const d=reportData,p=selectedPeriod();
    $("metricSchools").textContent=number(d.schools.length);
    $("metricStaff").textContent=number(d.staff.filter(x=>x.employment_status==="active").length);
    const selectedReturns=p?d.enrolments.filter(x=>x.academic_year===p.year&&x.term===p.term):[];
    const returnIds=new Set(selectedReturns.map(x=>x.id));
    const lines=d.lines.filter(x=>returnIds.has(x.return_id));
    const boys=lines.reduce((n,x)=>n+x.boys_count,0),girls=lines.reduce((n,x)=>n+x.girls_count,0),total=boys+girls;
    $("metricEnrolment").textContent=number(total);
    $("metricPeriod").textContent=p?p.year+" · "+p.term.replace("_"," "):"No approved period yet";
    $("periodNote").textContent=p?"Showing approved enrolment for "+p.year+" · "+p.term.replace("_"," ")+".":"No approved enrolment return is available yet.";
    barRows("ownershipBreakdown",[
      {label:"Public schools",value:d.schools.filter(x=>x.ownership==="public").length},
      {label:"Private schools",value:d.schools.filter(x=>x.ownership==="private").length}
    ]);
    barRows("genderBreakdown",[{label:"Boys",value:boys},{label:"Girls",value:girls}]);
    $("enrolmentTotalNote").textContent=number(total)+" learners across "+number(selectedReturns.length)+" approved school return(s).";
    const activeStaff=d.staff.filter(x=>x.employment_status==="active");
    barRows("staffBreakdown",[
      {label:"Teaching",value:activeStaff.filter(x=>x.staff_category==="teaching").length},
      {label:"Non-teaching",value:activeStaff.filter(x=>x.staff_category==="non_teaching").length},
      {label:"Education officers",value:activeStaff.filter(x=>x.staff_category==="education_officer").length}
    ]);
    const attendance=d.attendance;
    const studentExpected=attendance.reduce((n,x)=>n+x.student_expected,0),studentPresent=attendance.reduce((n,x)=>n+x.student_present,0);
    const teacherExpected=attendance.reduce((n,x)=>n+x.teacher_expected,0),teacherPresent=attendance.reduce((n,x)=>n+x.teacher_present,0);
    const rate=studentExpected?Math.round(studentPresent/studentExpected*100):0;
    $("metricAttendance").textContent=studentExpected?rate+"%":"—";
    statRows("attendanceBreakdown",[
      {label:"Approved daily returns",value:attendance.length},
      {label:"Students present / expected",value:studentPresent+" / "+studentExpected},
      {label:"Teachers present / expected",value:teacherPresent+" / "+teacherExpected},
      {label:"Teacher attendance rate",value:teacherExpected?Math.round(teacherPresent/teacherExpected*100)+"%":"—"}
    ]);
    statRows("inspectionBreakdown",[
      {label:"Approved inspections",value:d.inspections.length},
      {label:"Actions pending",value:d.inspections.filter(x=>x.action_status==="pending").length},
      {label:"Actions in progress",value:d.inspections.filter(x=>x.action_status==="in_progress").length},
      {label:"Actions completed",value:d.inspections.filter(x=>x.action_status==="completed").length},
      {label:"Actions verified",value:d.inspections.filter(x=>x.action_status==="verified").length}
    ]);
    statRows("submissionBreakdown",[
      {label:"Draft returns",value:d.enrolmentsAll.filter(x=>x.status==="draft").length},
      {label:"Submitted for review",value:d.enrolmentsAll.filter(x=>x.status==="submitted").length},
      {label:"Returned for correction",value:d.enrolmentsAll.filter(x=>x.status==="returned").length},
      {label:"Approved returns",value:d.enrolmentsAll.filter(x=>x.status==="approved").length}
    ]);
    $("generatedAt").textContent="Generated: "+new Date().toLocaleString("en-NG");
  }
  async function load(){
    $("refreshAnalytics").disabled=true;$("refreshAnalytics").textContent="Refreshing…";
    message("Loading authorised aggregate reports…",false);
    const queries=await Promise.all([
      client.from("schools").select("id,school_type,ownership,operational_status,publication_status").eq("operational_status","active"),
      client.from("staff_records").select("staff_category,employment_status"),
      client.from("enrolment_returns").select("id,academic_year,term,status").order("academic_year",{ascending:false}),
      client.from("daily_attendance_returns").select("student_expected,student_present,teacher_expected,teacher_present").eq("status","approved"),
      client.from("school_inspections").select("action_status").eq("status","approved")
    ]);
    const labels=["school registry","staff registry","enrolment returns","attendance returns","inspection records"];
    const failed=queries.findIndex(x=>x.error);
    if(failed!==-1){$("refreshAnalytics").disabled=false;$("refreshAnalytics").textContent="Refresh reports";message("A report source could not be read ("+labels[failed]+"). Check your role permissions or contact the Super Admin.",true);return;}
    const [schools,staff,enrolments,attendance,inspections]=queries.map(x=>x.data||[]);
    const approved=enrolments.filter(x=>x.status==="approved");
    const ids=approved.map(x=>x.id);
    let lines=[];
    if(ids.length){
      const result=await client.from("enrolment_return_lines").select("return_id,boys_count,girls_count,class_level").in("return_id",ids);
      if(result.error){$("refreshAnalytics").disabled=false;$("refreshAnalytics").textContent="Refresh reports";message("Approved enrolment totals could not be loaded. Check enrolment reporting permissions.",true);return;}
      lines=result.data||[];
    }
    reportData={schools,staff,enrolments:approved,enrolmentsAll:enrolments,attendance,inspections,lines};
    periods=[...new Map(approved.map(x=>[x.academic_year+"|"+x.term,{key:x.academic_year+"|"+x.term,year:x.academic_year,term:x.term}])).values()]
      .sort((a,b)=>b.year.localeCompare(a.year)||b.term.localeCompare(a.term));
    const old=$("periodFilter").value;
    $("periodFilter").innerHTML=periods.length?periods.map(p=>'<option value="'+esc(p.key)+'">'+esc(p.year)+" · "+esc(p.term.replace("_"," "))+'</option>').join(""):'<option value="">No approved period</option>';
    if(periods.some(p=>p.key===old))$("periodFilter").value=old;
    else if(periods.length)$("periodFilter").value=periods[0].key;
    render();
    $("refreshAnalytics").disabled=false;$("refreshAnalytics").textContent="Refresh reports";
    message("Reports refreshed. Only aggregate figures from records your role is permitted to read are included.",false);
  }
  function exportCsv(){
    if(!reportData)return;
    const d=reportData,p=selectedPeriod();
    const chosen=p?d.enrolments.filter(x=>x.academic_year===p.year&&x.term===p.term):[];
    const ids=new Set(chosen.map(x=>x.id)),lines=d.lines.filter(x=>ids.has(x.return_id));
    const boys=lines.reduce((n,x)=>n+x.boys_count,0),girls=lines.reduce((n,x)=>n+x.girls_count,0);
    const active=d.staff.filter(x=>x.employment_status==="active");
    const expected=d.attendance.reduce((n,x)=>n+x.student_expected,0),present=d.attendance.reduce((n,x)=>n+x.student_present,0);
    const rows=[["KAI-LEMS REPORT SUMMARY"],["Generated",new Date().toISOString()],["Academic year",p?.year||"No approved period"],["Term",p?.term||""],["Active schools",d.schools.length],["Approved enrolment",boys+girls],["Boys",boys],["Girls",girls],["Active teaching staff",active.filter(x=>x.staff_category==="teaching").length],["Active non-teaching staff",active.filter(x=>x.staff_category==="non_teaching").length],["Approved student attendance rate",expected?Math.round(present/expected*100)+"%":"No data"],["Approved attendance returns",d.attendance.length],["Approved inspections",d.inspections.length]];
    const csv=rows.map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));
    const a=document.createElement("a");a.href=url;a.download="KAI-LEMS-Report-Summary.csv";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
  }
  async function init(){
    const {data:{session},error}=await client.auth.getSession();
    if(error||!session)return;
    const {data:profile}=await client.from("user_profiles").select("role,is_active").eq("user_id",session.user.id).maybeSingle();
    if(!profile||!profile.is_active||!roles[profile.role])return;
    $("analyticsPrompt").hidden=true;$("analyticsWorkspace").hidden=false;
    $("analyticsIdentity").textContent=(session.user.email||"Signed-in user")+" · "+roles[profile.role];
    if(!allowed.includes(profile.role)){$("analyticsDenied").hidden=false;return;}
    $("analyticsArea").hidden=false;
    await load();
  }
  $("refreshAnalytics").addEventListener("click",load);
  $("periodFilter").addEventListener("change",render);
  $("exportAnalytics").addEventListener("click",exportCsv);
  $("printAnalytics").addEventListener("click",()=>window.print());
  init();
})();