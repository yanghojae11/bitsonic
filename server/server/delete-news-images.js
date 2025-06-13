require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

async function deleteAllImagesFromNews() {
  const folders = [
    '2025',
    'bloomingbit/2025',
    'general/2025',
    'nate/2025',
    'spotvnews/2025'
  ];

  for (const folder of folders) {
    const { data: list, error: listError } = await supabase
      .storage
      .from('news')
      .list(folder, { limit: 1000 });

    if (listError) {
      console.error(`❌ 리스트 실패: ${folder}`, listError);
      continue;
    }

    const filesToDelete = list?.map(item => `${folder}/${item.name}`) || [];

    if (filesToDelete.length > 0) {
      const { error: deleteError } = await supabase
        .storage
        .from('news')
        .remove(filesToDelete);

      if (deleteError) {
        console.error(`❌ 삭제 실패: ${folder}`, deleteError);
      } else {
        console.log(`✅ 삭제 완료: ${folder} (${filesToDelete.length}개)`);
      }
    } else {
      console.log(`ℹ️ 삭제 대상 없음: ${folder}`);
    }
  }
}

deleteAllImagesFromNews();
