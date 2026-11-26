# Hardware baseline

Source: local `lscpu` captured on 2026-11-14. See evidence/lscpu.txt.

| Property | Observed value |
| --- | --- |
| Model | 11th Gen Intel(R) Core(TM) i5-1135G7 @ 2.40GHz |
| Architecture | x86_64; 32-bit and 64-bit operating modes |
| Sockets / physical cores / logical CPUs | 1 / 4 / 8 |
| Threads per core | 2 |
| Byte order | Little endian |
| Physical / virtual address widths | 39 / 48 bits |
| Reported frequency limits | 400–4200 MHz |
| L1 data cache | 192 KiB total, 4 instances (48 KiB each) |
| L1 instruction cache | 128 KiB total, 4 instances (32 KiB each) |
| L2 cache | 5 MiB total, 4 instances (1.25 MiB each) |
| L3 cache | 8 MiB, 1 instance |

Per-instance cache sizes above are derived from reported totals and counts.
Frequency limits are not a promise of sustained speed. Logical CPUs are hardware
threads, not eight physical cores. Address widths do not indicate installed RAM.
The command does not reveal transistor layout or exact internal wiring.

Intel product reference (Tiger Lake):
https://www.intel.com/content/www/us/en/products/sku/208658/intel-core-i51135g7-processor-8m-cache-up-to-4-20-ghz/specifications.html

Intel architecture and instruction references:
https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html

Recheck relevant reference sections before implementing instruction behavior.
