'use client';

import React, { useEffect, useState } from 'react'

// 静的生成ではビルド時点の年がHTMLに焼き付き、年が変わっても再ビルドまで
// 更新されない。そのためサーバー側の年を初期値として表示し（ハイドレーション
// 不一致を避ける）、表示後にブラウザの現在年へ差し替えて自動更新する。
const copyright = ({ initialYear }: { initialYear: number }) => {
  const [currentYear, setCurrentYear] = useState(initialYear);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());
  }, []);

  return (
    <div className='no-print'>
        <small className='flex justify-center sm:justify-start'>&copy; {currentYear} IIDA Yuto</small>
    </div>
  )
}

export default copyright
