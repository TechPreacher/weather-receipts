export interface ResolvedLocation {
  lat: number;
  lon: number;
  name: string;
  country: string;
  timezone: string;
}

export interface CurrentWeather {
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  windDirection: number;
  weatherCode: number;
}

export interface DailyEntry {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  precipitation: number;
  windMax: number;
  sunrise: string;
  sunset: string;
}

export interface HourlyEntry {
  time: string;
  temperature: number;
  precipitationProbability: number;
  weatherCode: number;
}

export interface Forecast {
  timezone: string;
  current: CurrentWeather;
  daily: DailyEntry[];
  hourly?: HourlyEntry[];
}

export interface OpenMeteoForecastResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    weather_code: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    wind_speed_10m_max: number[];
    sunrise: string[];
    sunset: string[];
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: number[];
    weather_code: number[];
  };
}

export interface OpenMeteoGeocodingResult {
  results?: {
    latitude: number;
    longitude: number;
    name: string;
    country_code: string;
    country: string;
    timezone: string;
  }[];
}
