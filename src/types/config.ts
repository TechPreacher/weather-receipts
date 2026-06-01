export type PrinterModel = "t88v" | "t88vii";
export type Units = "metric" | "imperial";

export interface WeatherConfig {
  version: string;
  location?: string;
  units?: Units;
  printer?: string;
  printermodel?: PrinterModel;
  timezone?: string;
}

export const DEFAULT_CONFIG: WeatherConfig = {
  version: "0.1.0",
};
