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
    biography: (
      <>
        <p>
          青山学院大学理工学部情報テクノロジー学科 卒業見込
        </p>
      </>
    ),
  },
  {
    year: "2023",
    biography: (
      <>
        <p>
          神奈川県立秦野高等学校 卒業
        </p>
      </>
    ),
  },
  {
    year: "2004",
    biography: (
      <>
        <p>
          神奈川県平塚市生まれ
        </p>
      </>
    ),
  },
]

const biography = () => {
  return (
    <AccordionItem value="bios">
      <AccordionTrigger><h2 id='bios' className="py-0">経歴</h2></AccordionTrigger>
      <AccordionContent>
        <Table>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.year} className="flex flex-wrap sm:table-row border-b">
                <TableCell className="w-full sm:w-[20%] font-medium align-text-top px-2 sm:px-4 pb-0 sm:pb-4 leading-8">{item.year}</TableCell>
                <TableCell className="w-full sm:w-auto pt-0 sm:pt-4 px-2 sm:px-4">{item.biography}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </AccordionContent>
    </AccordionItem>
  )
}

export default biography