export type WeatherChoice = 'sunny' | 'showers' | 'rain';
export type TempChoice = 'cold-ac' | 'cool' | 'hot';
export type SettingChoice = 'indoor' | 'mixed' | 'outdoor';

export interface GearDecisionInput {
  weather: WeatherChoice;
  temp: TempChoice;
  setting: SettingChoice;
  overnight: boolean;
}

export interface GearItem {
  id: string;
  label: string;
  group: '基本必帶' | '天氣裝備' | '衣物保暖' | '過夜/晚歸';
}

export function decideGearList(input: GearDecisionInput): GearItem[] {
  const items: GearItem[] = [
    { id: 'phone', label: '電話、鎖匙、銀包/八達通', group: '基本必帶' },
    { id: 'tissue', label: '紙巾/濕紙巾', group: '基本必帶' },
  ];

  // Weather
  if (input.weather === 'sunny') {
    if (input.setting !== 'indoor') {
      items.push({ id: 'sunscreen', label: '防曬用品/太陽眼鏡', group: '天氣裝備' });
    }
    if (input.setting === 'outdoor') {
      items.push({ id: 'hat', label: '帽或晴雨兩用遮', group: '天氣裝備' });
    }
  } else if (input.weather === 'showers') {
    items.push({ id: 'fold-umbrella', label: '輕便摺遮', group: '天氣裝備' });
  } else if (input.weather === 'rain') {
    items.push({ id: 'umbrella', label: '長遮或防風堅固雨傘', group: '天氣裝備' });
    items.push({ id: 'shoe-cover', label: '防水鞋/後備襪', group: '天氣裝備' });
    items.push({ id: 'bag-towel', label: '小毛巾/遮套', group: '天氣裝備' });
  }

  // Temp
  if (input.temp === 'cold-ac') {
    items.push({ id: 'cardigan', label: '薄外套/披肩(防冷氣)', group: '衣物保暖' });
  } else if (input.temp === 'cool') {
    items.push({ id: 'light-jacket', label: '輕便外搭', group: '衣物保暖' });
  } else if (input.temp === 'hot') {
    items.push({ id: 'water', label: '凍飲水樽', group: '衣物保暖' });
    if (input.setting !== 'indoor') {
      items.push({ id: 'fan', label: '手提小風扇/吸汗巾', group: '衣物保暖' });
    }
  }

  // Setting
  if (input.setting === 'outdoor') {
    items.push({ id: 'powerbank', label: '尿袋(行動電源)與充電線', group: '基本必帶' });
    items.push({ id: 'mosquito', label: '蚊怕水/止痕貼', group: '天氣裝備' });
  } else if (input.setting === 'mixed') {
    items.push({ id: 'powerbank', label: '尿袋(行動電源)與充電線', group: '基本必帶' });
  }

  // Overnight / late return
  if (input.overnight) {
    if (!items.some((i) => i.id === 'powerbank')) {
      items.push({ id: 'powerbank', label: '尿袋(行動電源)與充電線', group: '基本必帶' });
    }
    items.push({ id: 'charger', label: '牆插充電器', group: '過夜/晚歸' });
    items.push({ id: 'toiletries', label: '個人護理/隱形眼鏡藥水', group: '過夜/晚歸' });
    items.push({ id: 'clothes', label: '替換衣物與底衫褲', group: '過夜/晚歸' });
  }

  return items;
}
