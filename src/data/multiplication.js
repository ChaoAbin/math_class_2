export const multiplicationQuestions=[
  {id:'choice',label:'選擇題',prompt:'3＋3＋3＋3 可以寫成哪一個乘法算式？',choices:['3 × 4','4 × 3','3 × 3'],answer:'3 × 4',explanation:'正確算式是 3 × 4。每組有 3 個，一共有 4 組。'},
  {id:'fill',label:'填填看',prompt:'把 2＋2＋2＋2＋2 寫成乘法算式。',fields:[['被乘數',2],['乘數',5],['積',10]],explanation:'2 連加 5 次，就是 2 × 5＝10。'},
  {id:'calculate',label:'算算看',prompt:'7 × 8＝？',fields:[['計算結果',56]],explanation:'7 × 8＝56。'},
  {id:'wheel',label:'乘法圓盤',prompt:'用圓心的 8 乘以每格的數字，填入積。',base:8,factors:[1,3,6,9],fields:[['8 × 1 的積',8],['8 × 3 的積',24],['8 × 6 的積',48],['8 × 9 的積',72]],explanation:'8 × 1＝8、8 × 3＝24、8 × 6＝48、8 × 9＝72。'},
  {id:'story',label:'生活應用題',prompt:'每盒有 6 顆草莓，7 盒共有幾顆草莓？請填寫乘法算式。',fields:[['每盒顆數',6],['盒數',7],['共有幾顆',42]],unit:'顆',explanation:'每盒 6 顆，共 7 盒，所以 6 × 7＝42，共有 42 顆草莓。'},
];
