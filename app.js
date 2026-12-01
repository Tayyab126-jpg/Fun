/* MathVerse — all calculations run locally in the browser. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const HISTORY_KEY = "mathverse_history_v1";
  const THEME_KEY = "mathverse_theme";
  let history = loadHistory();
  let currentExpression = "";
  let lastAnswer = 0;

  function loadHistory() {
    try { const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); return Array.isArray(value) ? value : []; }
    catch { return []; }
  }
  function saveHistory() {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 300))); } catch { toast("Could not save history in this browser."); }
    renderHistory();
    updateDashboard();
  }
  function toast(message) {
    const el = $("toast"); el.textContent = message; el.classList.add("show");
    clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove("show"), 2600);
  }
  function format(value) {
    if (!Number.isFinite(value)) return "Undefined";
    if (Object.is(value, -0)) value = 0;
    return Number(value.toPrecision(11)).toLocaleString("en-US", { maximumFractionDigits: 10 });
  }
  function addHistory(tool, expression, result) {
    history.unshift({ id: Date.now() + Math.random().toString(16).slice(2), tool, expression: String(expression), result: String(result), date: new Date().toISOString() });
    saveHistory();
  }
  function gcdBigInt(a, b) {
    a = a < 0n ? -a : a; b = b < 0n ? -b : b;
    while (b) [a, b] = [b, a % b];
    return a;
  }
  function lcmBigInt(a, b) {
    if (a === 0n || b === 0n) return 0n;
    return (a / gcdBigInt(a, b)) * (b < 0n ? -b : b);
  }
  function formatBigInt(value) { return value.toLocaleString("en-US"); }
  function validIntegerList(raw) {
    const parts = raw.trim().split(/[,\s]+/).filter(Boolean);
    if (parts.length < 2 || parts.length > 30 || parts.some(v => !/^\d+$/.test(v))) throw new Error("Enter 2–30 positive whole numbers, separated by commas or spaces.");
    const nums = parts.map(Number);
    if (nums.some(n => !Number.isSafeInteger(n) || n < 1)) throw new Error("Numbers must be positive safe integers.");
    return nums;
  }
  function escapeHTML(s) { return String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
  function showResult(id, html) { $(id).innerHTML = html; }
  function saveAndToast(tool, expression, result) { addHistory(tool, expression, result); toast("Calculation saved to history."); }

  // Navigation
  function showView(name) {
    document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === `view-${name}`));
    document.querySelectorAll(".nav-item[data-view]").forEach(b => b.classList.toggle("active", b.dataset.view === name));
    const label = ({dashboard:"Dashboard",calculator:"Calculator","number-tools":"Number tools",percentage:"Percentage",fractions:"Fractions",history:"History",about:"About MathVerse"})[name] || "Dashboard";
    $("pageCrumb").textContent = label;
    $("sidebar").classList.remove("open");
    window.scrollTo({top:0,behavior:"smooth"});
    if (name === "history") renderHistory();
  }
  document.addEventListener("click", e => {
    const target = e.target.closest("[data-view]");
    if (target) showView(target.dataset.view);
  });
  $("menuToggle").addEventListener("click", () => $("sidebar").classList.toggle("open"));
  document.addEventListener("click", e => {
    if (window.innerWidth <= 760 && $("sidebar").classList.contains("open") && !e.target.closest("#sidebar") && !e.target.closest("#menuToggle")) $("sidebar").classList.remove("open");
  });

  // Theme
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* Theme still works for this session. */ }
    $("themeToggle").innerHTML = `<i data-lucide="${theme === "dark" ? "sun" : "moon"}"></i>`;
    if (window.lucide) lucide.createIcons();
  }
  let savedTheme = null;
  try { savedTheme = localStorage.getItem(THEME_KEY); } catch { /* Storage may be disabled. */ }
  setTheme(savedTheme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  $("themeToggle").addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

  // Dashboard
  const tips = ["Every number greater than 1 has a prime factorization.","Zero is an even number.","A prime number has exactly two positive factors.","The sum of the angles in a triangle is 180°.","The number π is approximately 3.14159.","A percentage is a fraction out of 100."];
  $("mathTip").textContent = tips[new Date().getDate() % tips.length];
  $("todayLabel").textContent = new Intl.DateTimeFormat("en", {weekday:"short",month:"short",day:"numeric"}).format(new Date());
  $("year").textContent = new Date().getFullYear();
  function updateDashboard() {
    const today = new Date().toDateString();
    $("statTotal").textContent = history.length;
    $("statToday").textContent = history.filter(x => new Date(x.date).toDateString() === today).length;
    $("historyCount").textContent = history.length;
    const recent = history.slice(0,4);
    $("recentList").innerHTML = recent.length ? recent.map(item => `<div class="recent-item"><span class="recent-symbol"><i data-lucide="${iconFor(item.tool)}"></i></span><div class="recent-copy"><strong>${escapeHTML(item.expression)}</strong><small>${escapeHTML(item.tool)} · ${relativeDate(item.date)}</small></div><span class="recent-value">${escapeHTML(item.result)}</span></div>`).join("") : `<div class="empty-state"><i data-lucide="clock-3"></i><strong>No calculations yet</strong><span>Your recent work will show up here.</span></div>`;
    if (window.lucide) lucide.createIcons();
  }
  function iconFor(tool) { return tool.toLowerCase().includes("fraction") ? "divide" : tool.toLowerCase().includes("percentage") || tool.toLowerCase().includes("discount") ? "percent" : tool.toLowerCase().includes("calculator") ? "calculator" : "binary"; }
  function relativeDate(date) {
    const d = new Date(date), now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
    return d.toLocaleDateString([], {month:"short",day:"numeric"});
  }

  // Number tools
  $("lcmButton").addEventListener("click", () => {
    try {
      const nums = validIntegerList($("numberInput").value);
      const bigNums = nums.map(BigInt);
      const h = bigNums.reduce(gcdBigInt), l = bigNums.reduce(lcmBigInt);
      showResult("numberResult", `<div class="result-box"><div class="result-label">YOUR RESULTS</div><div class="result-pair"><div><small>Least common multiple · LCM</small><strong>${formatBigInt(l)}</strong></div><div><small>Greatest common divisor · HCF</small><strong>${formatBigInt(h)}</strong></div></div><p>Numbers: ${nums.join(", ")}</p></div>`);
      saveAndToast("LCM & HCF", nums.join(", "), `LCM ${l.toString()} · HCF ${h.toString()}`);
    } catch (err) { showResult("numberResult", `<p class="error-message">${escapeHTML(err.message)}</p>`); }
  });
  $("numberClear").addEventListener("click", () => { $("numberInput").value = ""; $("numberResult").innerHTML = `<div class="result-placeholder"><i data-lucide="calculator"></i><span>Your results will appear here.</span></div>`; if(window.lucide)lucide.createIcons(); });
  function isPrime(n) {
    if (n < 2) return false;
    if (n % 2 === 0) return n === 2;
    for (let i=3; i<=Math.sqrt(n); i+=2) if(n%i===0) return false;
    return true;
  }
  $("primeButton").addEventListener("click", () => {
    const raw = $("primeInput").value, n = Number(raw);
    if (raw.trim() === "" || !Number.isSafeInteger(n) || n < 0) { showResult("primeResult", `<p class="error-message">Enter a non-negative whole number within the safe integer range.</p>`); return; }
    const prime = isPrime(n);
    let explanation = n < 2 ? "Prime numbers are whole numbers greater than 1 with exactly two positive factors." : prime ? `${n} is divisible only by 1 and itself.` : `${n} has more than two positive factors.`;
    showResult("primeResult", `<div class="result-box"><span class="prime-badge ${prime ? "" : "no"}">${prime ? "PRIME NUMBER" : "NOT PRIME"}</span><div class="result-number">${n.toLocaleString()}</div><p>${explanation}</p></div>`);
    saveAndToast("Prime checker", `Is ${n} prime?`, prime ? "Prime" : "Not prime");
  });
  $("factorButton").addEventListener("click", () => {
    const raw=$("factorInput").value,n=Number(raw);
    if(raw.trim()===""||!Number.isSafeInteger(n)||n<1||n>100000000){showResult("factorResult",`<p class="error-message">Enter a whole number from 1 to 100,000,000.</p>`);return;}
    const factors=[]; for(let i=1;i<=Math.sqrt(n);i++){if(n%i===0){factors.push(i);if(i!==n/i)factors.push(n/i);}}
    factors.sort((a,b)=>a-b); const multiples=Array.from({length:10},(_,i)=>n*(i+1));
    showResult("factorResult",`<div class="result-box"><div class="result-label">FACTORS (${factors.length})</div><p>${factors.join(", ")}</p><div class="result-label" style="margin-top:12px">FIRST 10 MULTIPLES</div><p>${multiples.join(", ")}</p></div>`);
    saveAndToast("Factors & multiples", `Factors of ${n}`, `${factors.length} factors`);
  });

  // Percentage tools
  function readNum(id) { const raw=$(id).value; if(raw.trim()===""||!Number.isFinite(Number(raw))) throw new Error("Please fill in all fields with valid numbers."); return Number(raw); }
  $("percentOfButton").addEventListener("click",()=>{try{const p=readNum("percentA"),n=readNum("percentB"),r=p/100*n; $("percentOfResult").innerHTML=`<strong>${format(r)}</strong> is ${format(p)}% of ${format(n)}.`;saveAndToast("Percentage",`${p}% of ${n}`,format(r));}catch(e){$("percentOfResult").textContent=e.message;}});
  $("changeButton").addEventListener("click",()=>{try{const a=readNum("changeOld"),b=readNum("changeNew");if(a===0)throw new Error("Original value cannot be zero.");const r=(b-a)/Math.abs(a)*100,word=r>0?"increase":r<0?"decrease":"no change";$("changeResult").innerHTML=`<strong>${format(Math.abs(r))}%</strong> ${word}.`;saveAndToast("Percentage change",`${a} → ${b}`,`${format(r)}%`);}catch(e){$("changeResult").textContent=e.message;}});
  $("discountButton").addEventListener("click",()=>{try{const p=readNum("priceInput"),d=readNum("discountInput");if(p<0||d<0||d>100)throw new Error("Price must be non-negative and discount must be between 0 and 100%.");const saved=p*d/100,final=p-saved;$("discountResult").innerHTML=`<strong>${format(final)}</strong> final price · You save ${format(saved)}.`;saveAndToast("Discount",`${format(d)}% off ${format(p)}`,format(final));}catch(e){$("discountResult").textContent=e.message;}});

  // Fraction arithmetic
  $("fractionButton").addEventListener("click",()=>{
    try {
      const raw = ["fracA","fracB","fracC","fracD"].map(id => $(id).value.trim());
      if (raw.some(v => !/^[+-]?\\d+$/.test(v))) throw new Error("Use whole numbers for fraction numerators and denominators.");
      let [a,b,c,d] = raw.map(BigInt);
      const op=$("fracOperator").value;
      if(b===0n||d===0n) throw new Error("A denominator cannot be zero.");
      if(op==="/"&&c===0n) throw new Error("Cannot divide by a fraction equal to zero.");
      let n,den;
      if(op==="+"){n=a*d+c*b;den=b*d;}
      else if(op==="-"){n=a*d-c*b;den=b*d;}
      else if(op==="*"){n=a*c;den=b*d;}
      else {n=a*d;den=b*c;}
      if(den<0n){n=-n;den=-den;}
      const divisor=gcdBigInt(n,den); n/=divisor; den/=divisor;
      const decimal=Number(n)/Number(den);
      const decimalText=Number.isFinite(decimal) ? format(decimal) : "Too large to display as a decimal";
      const resultText=`${n}/${den} (${decimalText})`;
      $("fractionResult").innerHTML=`<div class="fraction-answer"><div class="fraction-large">${n.toString()}<br>―<br>${den.toString()}</div><div><strong>Simplified result</strong><p>${decimalText} as a decimal</p><p>${escapeHTML(`${a}/${b} ${op} ${c}/${d}`)}</p></div></div>`;
      saveAndToast("Fraction calculator",`${a}/${b} ${op} ${c}/${d}`,resultText);
    } catch(e) { $("fractionResult").innerHTML=`<p class="error-message">${escapeHTML(e.message)}</p>`; }
  });

  // Safe expression evaluator: tokenize and parse; never uses eval().
  function tokenize(input) {
    const s=input.replace(/π/g,"pi").replace(/×/g,"*").replace(/÷/g,"/");
    const tokens=[]; let i=0;
    while(i<s.length){
      if(/\s/.test(s[i])){i++;continue;}
      const number=s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i);
      if(number){tokens.push({type:"number",value:Number(number[0])});i+=number[0].length;continue;}
      const ident=s.slice(i).match(/^[a-z]+/i);
      if(ident){tokens.push({type:"name",value:ident[0].toLowerCase()});i+=ident[0].length;continue;}
      if("+-*/^()%".includes(s[i])){tokens.push({type:"op",value:s[i]});i++;continue;}
      throw new Error(`Unexpected character: ${s[i]}`);
    }
    return tokens;
  }
  function evaluateExpression(input) {
    const tokens=tokenize(input);let pos=0;
    const peek=()=>tokens[pos], take=()=>tokens[pos++];
    const expect=(v)=>{if(!peek()||peek().value!==v)throw new Error(`Expected "${v}"`);take();};
    function primary(){
      const t=take();if(!t)throw new Error("Incomplete expression");
      if(t.type==="number")return t.value;
      if(t.type==="name"){
        if(t.value==="pi")return Math.PI;if(t.value==="e")return Math.E;if(t.value==="ans")return lastAnswer;
        if(["sqrt","sin","cos","tan","log","ln","abs"].includes(t.value)){expect("(");const x=expression(0);expect(")");const f={sqrt:Math.sqrt,sin:Math.sin,cos:Math.cos,tan:Math.tan,log:Math.log10,ln:Math.log,abs:Math.abs}[t.value];return f(x);}
        throw new Error(`Unknown function or constant: ${t.value}`);
      }
      if(t.value==="("){const x=expression(0);expect(")");return x;}
      if(t.value==="+"||t.value==="-"){const x=expression(4);return t.value==="-"?-x:x;}
      throw new Error("Invalid expression");
    }
    function expression(minPrec){
      let left=primary();
      while(peek()){
        let op=peek().value,prec={"+":1,"-":1,"*":2,"/":2,"%":2,"^":3}[op];
        if(prec===undefined||prec<minPrec)break;take();
        const right=expression(prec+(op==="^"?0:1));
        if(op==="+")left+=right;else if(op==="-")left-=right;else if(op==="*")left*=right;else if(op==="/")left/=right;else if(op==="%")left%=right;else if(op==="^")left=Math.pow(left,right);
      }
      return left;
    }
    if(!tokens.length)throw new Error("Enter a calculation first.");
    const result=expression(0);if(pos!==tokens.length)throw new Error("Check the expression near the end.");
    if(!Number.isFinite(result))throw new Error("The result is not a finite number.");
    return result;
  }
  function renderCalc() { $("calcExpression").textContent=currentExpression || "Ready for your first calculation"; }
  function insertCalc(value){currentExpression+=value;renderCalc();}
  function calculate(){
    try{const result=evaluateExpression(currentExpression);lastAnswer=result;$("calcResult").textContent=format(result);$("calcExpression").textContent=currentExpression+" =";$("calcLastResult").textContent=format(result);saveAndToast("Scientific calculator",currentExpression,format(result));}
    catch(e){$("calcResult").textContent="Error";$("calcExpression").textContent=e.message;toast(e.message);}
  }
  $("calcKeypad").addEventListener("click",e=>{
    const btn=e.target.closest("button");if(!btn)return;
    if(btn.dataset.action==="clear"){currentExpression="";$("calcResult").textContent="0";renderCalc();}
    else if(btn.dataset.action==="delete"){currentExpression=currentExpression.slice(0,-1);renderCalc();}
    else if(btn.dataset.action==="equals")calculate();
    else if(btn.dataset.value)insertCalc(btn.dataset.value);
  });
  document.querySelectorAll(".function-grid button").forEach(b=>b.addEventListener("click",()=>insertCalc(b.dataset.value)));
  async function copyText(value) {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(String(value));
      else {
        const field=document.createElement("textarea"); field.value=String(value);
        field.style.position="fixed"; field.style.opacity="0"; document.body.appendChild(field);
        field.select(); const copied=document.execCommand("copy"); field.remove();
        if(!copied) throw new Error("Clipboard unavailable");
      }
      toast("Copied to clipboard.");
    } catch { toast("Copy is unavailable in this browser."); }
  }
  $("copyCalcResult").addEventListener("click",()=>{
    const value=$("calcResult").textContent.trim();
    if(!value || value==="0" && !$("calcExpression").textContent.includes("=")) { toast("Calculate something first."); return; }
    copyText(value);
  });
  document.addEventListener("keydown",e=>{
    const active=document.activeElement,typing=active&&(active.tagName==="INPUT"||active.tagName==="TEXTAREA"||active.tagName==="SELECT");
    if(typing)return;
    if(/^[0-9.+\-*/()%]$/.test(e.key)){insertCalc(e.key);}
    else if(e.key==="Enter"&&$("view-calculator").classList.contains("active")){e.preventDefault();calculate();}
    else if(e.key==="Backspace"&&$("view-calculator").classList.contains("active")){currentExpression=currentExpression.slice(0,-1);renderCalc();}
    else if(e.key==="Escape"&&$("view-calculator").classList.contains("active")){currentExpression="";$("calcResult").textContent="0";renderCalc();}
  });

  // History
  function renderHistory(){
    const query=($("historySearch")?.value||"").toLowerCase();
    const filtered=history.filter(x=>[x.tool,x.expression,x.result].join(" ").toLowerCase().includes(query));
    $("historyTable").innerHTML=filtered.length?filtered.map(item=>`<tr><td>${escapeHTML(item.expression)}</td><td>${escapeHTML(item.result)}</td><td>${escapeHTML(item.tool)}</td><td>${new Date(item.date).toLocaleString([], {month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}</td><td><button class="delete-row" data-delete="${escapeHTML(item.id)}" aria-label="Delete calculation"><i data-lucide="trash-2"></i></button></td></tr>`).join(""):`<tr><td colspan="5" class="table-empty">${query?"No matching calculations.":"No calculations saved yet."}</td></tr>`;
    if(window.lucide)lucide.createIcons();
  }
  $("historySearch").addEventListener("input",renderHistory);
  $("historyTable").addEventListener("click",e=>{
    const btn=e.target.closest("[data-delete]");if(!btn)return;
    history=history.filter(x=>String(x.id)!==btn.dataset.delete);saveHistory();toast("Calculation deleted.");
  });
  $("clearHistory").addEventListener("click",()=>{
    if(!history.length){toast("History is already empty.");return;}
    if(confirm("Clear all saved calculations? This cannot be undone.")){history=[];saveHistory();toast("All history cleared.");}
  });
  $("exportHistory").addEventListener("click",()=>{
    if(!history.length){toast("There is no history to export.");return;}
    const rows=[["Calculation","Result","Tool","Date"],...history.map(x=>[x.expression,x.result,x.tool,x.date])];
    const csv=rows.map(row=>row.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\r\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}),url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download="mathverse-history.csv";a.click();URL.revokeObjectURL(url);toast("CSV export downloaded.");
  });

  // Initial render
  updateDashboard();
  if(window.lucide)lucide.createIcons();
})();
