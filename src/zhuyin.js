// BpmfVS v1.500: U+E01E1 selects the second reading (重 ㄔㄨㄥˊ、調 ㄉㄧㄠˋ、和 ㄏㄢˋ).
// Leave any variation selector already supplied by the question author intact.
export function withBpmfVariants(text){
 return text.replace(/(?:重(?=[做新])|(?<=步)調|和)(?![\uFE00-\uFE0F\u{E0100}-\u{E01EF}])/gu,'$&\u{E01E1}');
}
