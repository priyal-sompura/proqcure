export function limitYear(
  event: any, 
  preventPastDate: boolean = false, 
  preventFutureDate: boolean = false
) {
  const inputValue: string = event.target.value;
  const parts = inputValue.split('-');
  
  if (parts.length === 3 && parts[0].length > 4) {
    event.target.value = inputValue.slice(0, 4) + '-' + parts[1] + '-' + parts[2];
  }

  const currentDate = new Date();
  const inputDate = new Date(inputValue);

  if (preventPastDate && inputDate < currentDate) {
    const year = currentDate.getFullYear();
    const month = (currentDate.getMonth() + 1).toString().padStart(2, '0');
    const day = currentDate.getDate().toString().padStart(2, '0');
    event.target.value = `${year}-${month}-${day}`;
  }

  if (preventFutureDate && inputDate > currentDate) {
    const year = currentDate.getFullYear();
    const month = (currentDate.getMonth() + 1).toString().padStart(2, '0');
    const day = currentDate.getDate().toString().padStart(2, '0');
    event.target.value = `${year}-${month}-${day}`;
  }
}
