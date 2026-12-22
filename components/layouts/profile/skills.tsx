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
    category: "Frontend",
    contents: (
      <>
        <p>HTML, CSS, Javascript, Next.js, Ruby on Rails, Tailwind CSS, Sass</p>
      </>
    ),
  },
  {
    category: "Language",
    contents: (
      <>
        <p>C, Java, Ruby</p>
      </>
    ),
  },
  {
    category: "Design",
    contents: (
      <>
        <p>Illustrator, After Effects, Premiere Pro, Photoshop, Figma</p>
      </>
    ),
  },
]

const biography = () => {
  return (
    <AccordionItem value="skills">
      <AccordionTrigger><h2 id='skills' className="py-0">技術</h2></AccordionTrigger>
      <AccordionContent>
        <Table>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.category} className="flex flex-wrap sm:table-row border-b">
                <TableCell className="w-full sm:w-[20%] font-medium align-text-top px-2 sm:px-4 pb-0 sm:pb-4 leading-8">{item.category}</TableCell>
                <TableCell className="w-full sm:w-auto pt-0 sm:pt-4 px-2 sm:px-4">{item.contents}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </AccordionContent>
    </AccordionItem>
  )
}

export default biography