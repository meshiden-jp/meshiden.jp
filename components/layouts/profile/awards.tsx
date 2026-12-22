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
    year: "2024",
    award: (
      <>
        <p><a href="https://topaz.dev/projects/ac3c682bb55442262681">Progateハッカソン 優秀賞（団） <i className="fa-solid fa-arrow-up-right-from-square"></i></a></p>
      </>
    ),
  },
  {
    year: "2022",
    award: (
      <>
        <p><a href="https://express.adobe.com/page/SQ8KHbD94RDKy/">SDGsクリエイティブアイデアコンテスト2021 優秀賞（個） <i className="fa-solid fa-arrow-up-right-from-square"></i></a></p>
        <p>平塚秦野地区県立学校交通安全大会ポスターの部 最優秀賞（個）</p>
      </>
    ),
  },
]

const award = () => {
  return (
    <AccordionItem value="awards">
      <AccordionTrigger><h2 id='awards' className="py-0">受賞</h2></AccordionTrigger>
      <AccordionContent>
        <Table>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.year} className="flex flex-wrap sm:table-row border-b">
                <TableCell className="w-full sm:w-[20%] font-medium align-text-top px-2 sm:px-4 pb-0 sm:pb-4 leading-8">{item.year}</TableCell>
                <TableCell className="w-full sm:w-auto pt-0 sm:pt-4 px-2 sm:px-4">{item.award}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </AccordionContent>
    </AccordionItem>
  )
}

export default award