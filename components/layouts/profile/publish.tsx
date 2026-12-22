import React from 'react'
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@/components/ui/table"

const items = [
  {
    year: "2027",
    publish: (
      <>
        <p><strong>バースト欠損下における注意マスクを用いた Wi-Fi センシングの検討</strong><br/>川森 悠矢，飯田 優斗，山下 優衣，戸辺 義人：電子情報通信学会 総合大会，2027-3</p>
        <p><strong>強化学習を用いたWi-Fiセンシング受信機位置の最適化</strong><br/>飯田 優斗，伊藤 立稀，川喜田 佑介，戸辺 義人：情報処理学会 第89回全国大会，2027-3</p>
      </>
    ),
  },
  {
    year: "2026",
    publish: (
      <>
        <p><strong>強化学習を用いたWi-Fiセンシング受信機の最適位置決定方法の自動化</strong><br/>飯田 優斗，伊藤 立稀，川喜田 佑介，戸辺 義人：計測自動制御学会 スマートセンシングシステム部会，2026-10</p>
      </>
    ),
  },
]

const publish = () => {
  return (
    <AccordionItem value="publishes">
      <AccordionTrigger><h2 id='publishes' className="py-0">出版</h2></AccordionTrigger>
      <AccordionContent>
        <Table>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.year} className="flex flex-wrap sm:table-row border-b">
                <TableCell className="w-full sm:w-[20%] font-medium align-text-top px-2 sm:px-4 pb-0 sm:pb-4 leading-8">{item.year}</TableCell>
                <TableCell className="w-full sm:w-auto pt-0 sm:pt-4 px-2 sm:px-4">{item.publish}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </AccordionContent>
    </AccordionItem>
  )
}

export default publish