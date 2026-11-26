/* Optional x86-64 oracle: build with cc -O2 -mno-red-zone. */
#include <stdio.h>
int main(void) {
 for(unsigned a=0;a<256;a++) for(unsigned b=0;b<256;b++) {
  unsigned char result=(unsigned char)a, source=(unsigned char)b, copied;
  unsigned long before,after;
  __asm__ volatile("addb %b4, %b0\n\tpushfq\n\tpopq %1\n\tmovb %b0, %b3\n\tpushfq\n\tpopq %2"
   : "+&q"(result), "=&r"(before), "=&r"(after), "=&q"(copied) : "q"(source) : "cc", "memory");
  if(copied!=result || ((before^after)&0x8d5UL)) return 2;
  unsigned char values[2]={result,(unsigned char)(((after>>0)&1)|(((after>>11)&1)<<1)|(((after>>7)&1)<<2)|(((after>>6)&1)<<3)|(((after>>4)&1)<<4)|(((after>>2)&1)<<5))};
  if(fwrite(values,1,2,stdout)!=2)return 3;
 }
 return 0;
}
