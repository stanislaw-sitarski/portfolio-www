#include <iostream>
using namespace std;
int main () {

	int choice;
	char odpowiedz;
	cout << "Dostepne akcje\n";
	cout << "case 1: dodaj ocene\n";
	cout << "case 2: Pokaz srednia\n";
	
	cout << "co chcesz dzisiaj zrobic: ";
	cin >> choice;
	
	switch (choice) {
		case 1: cout << "Dodaj ocene\n"; break;
		case 2: cout << "Pokaz srednia\n"; break;
		default: cout << "Nieznana opcja\n"; break;
	}

	cout << "Pytanie: Do czego jest HTML?\n";
	cout << "Odpowiedzi: \n";
	cout << "A     B\n";
	cout << "C     D\n";

	cin >> odpowiedz;
	
	switch (odpowiedz) {
		case 'b':
		case 'B':
			cout << " Poprawna odpowiedz!!\n";
			break;
		default: cout << "zla odpowiedz/nieznana odpowiedz";
	}
	return 0;
}